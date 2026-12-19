using Athlify.Api.Domain.Common;
using Athlify.Model.Database;
using Athlify.Model.Wahoo;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Athlify.Api.Domain.Wahoo;

/// <summary>Credentials, connecting, refreshing and disconnecting; the only module that sees secrets and tokens.</summary>
public sealed class WahooConnections(
    IWahooApi api,
    WahooSettings settings,
    WahooTokenCipher cipher,
    WahooStateSigner stateSigner,
    WahooRefreshLocks locks,
    TimeProvider timeProvider)
{
    private const int MaxRedirectUriLength = 500;
    private static readonly TimeSpan ExpiryMargin = TimeSpan.FromMinutes(1);

    public async Task<WahooStatus> GetStatusAsync(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        var clientId = await db.WahooCredentials.Select(c => c.ClientId).FirstOrDefaultAsync(cancellationToken);
        var connection = await db.WahooConnections.AsNoTracking().FirstOrDefaultAsync(cancellationToken);
        return new WahooStatus(
            settings.IsConfigured,
            clientId,
            connection is not null,
            connection?.LastSyncAt,
            connection?.LastSyncStatus ?? SyncStatus.Never,
            connection?.LastSyncError);
    }

    public async Task SaveCredentialsAsync(
        AthlifyDbContext db,
        string clientId,
        string clientSecret,
        CancellationToken cancellationToken)
    {
        ThrowIfNotConfigured();
        await ThrowIfConnectedAsync(db, cancellationToken);
        var errors = new ValidationErrors();
        errors.Text(clientId, "clientId", WahooCredentials.MaxLength, required: true);
        errors.Text(clientSecret, "clientSecret", WahooCredentials.MaxLength, required: true);
        errors.ThrowIfAny();

        var credentials = await db.WahooCredentials.FirstOrDefaultAsync(cancellationToken);
        if (credentials is null)
        {
            credentials = new WahooCredentials();
            db.WahooCredentials.Add(credentials);
        }

        credentials.ClientId = clientId.Trim();
        credentials.ClientSecret = cipher.Encrypt(clientSecret.Trim());
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task RemoveCredentialsAsync(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        await ThrowIfConnectedAsync(db, cancellationToken);
        db.WahooCredentials.RemoveRange(await db.WahooCredentials.ToListAsync(cancellationToken));
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<Uri> StartAsync(
        AthlifyDbContext db,
        int userId,
        string redirectUri,
        CancellationToken cancellationToken)
    {
        ThrowIfNotConfigured();
        ThrowIfNotWebAddress(redirectUri);
        var credentials = await RequireCredentialsAsync(db, userId, cancellationToken);
        return api.AuthorizeUrl(credentials.ClientId, redirectUri, stateSigner.Create(userId, redirectUri));
    }

    public async Task ConnectAsync(
        AthlifyDbContext db,
        int userId,
        string code,
        string state,
        CancellationToken cancellationToken)
    {
        ThrowIfNotConfigured();
        if (!stateSigner.TryRead(state, userId, out var redirectUri))
        {
            throw DomainGraphQLException.Wahoo(DomainGraphQLException.WahooStateInvalidCode);
        }

        var credentials = await RequireCredentialsAsync(db, userId, cancellationToken);
        WahooTokens tokens;
        long wahooUserId;
        try
        {
            tokens = await api.ExchangeCodeAsync(Decrypt(credentials), redirectUri, code, cancellationToken);
            wahooUserId = await api.GetUserIdAsync(tokens.AccessToken, cancellationToken);
            await api.EnsureWorkoutsReadableAsync(tokens.AccessToken, cancellationToken);
        }
        catch (WahooApiException exception)
        {
            throw ToError(exception);
        }

        var linkedElsewhere = await db.WahooConnections
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .AnyAsync(c => c.WahooUserId == wahooUserId && c.UserId != userId, cancellationToken);
        if (linkedElsewhere)
        {
            throw DomainGraphQLException.Wahoo(DomainGraphQLException.WahooAccountAlreadyLinkedCode);
        }

        var connection = await db.WahooConnections.FirstOrDefaultAsync(cancellationToken);
        if (connection is null)
        {
            connection = new WahooConnection { UserId = userId };
            db.WahooConnections.Add(connection);
        }

        connection.WahooUserId = wahooUserId;
        Store(connection, tokens);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw DomainGraphQLException.Wahoo(DomainGraphQLException.WahooAccountAlreadyLinkedCode);
        }
    }

    /// <summary>
    /// Asks Wahoo whether the stored grant still works. A revoked grant or a grant of another Wahoo account removes the
    /// connection; every other problem leaves it as it is.
    /// </summary>
    public async Task<WahooCheckOutcome> CheckAsync(AthlifyDbContext db, int userId, CancellationToken cancellationToken)
    {
        ThrowIfNotConfigured();
        var storedWahooUserId = await Owned(db, userId)
            .Select(c => (long?)c.WahooUserId)
            .FirstOrDefaultAsync(cancellationToken);
        if (storedWahooUserId is null)
        {
            return WahooCheckOutcome.Disconnected;
        }

        try
        {
            var accessToken = await GetAccessTokenAsync(db, userId, cancellationToken);
            if (await api.GetUserIdAsync(accessToken, cancellationToken) != storedWahooUserId)
            {
                await RemoveConnectionAsync(db, userId, cancellationToken);
                return WahooCheckOutcome.Disconnected;
            }

            await api.EnsureWorkoutsReadableAsync(accessToken, cancellationToken);
            return WahooCheckOutcome.Ok;
        }
        catch (WahooApiException exception)
        {
            if (exception.Failure is WahooFailure.Unauthorized or WahooFailure.TokenUnreadable)
            {
                await RemoveConnectionAsync(db, userId, cancellationToken);
            }

            return exception.Failure switch
            {
                WahooFailure.Unauthorized or WahooFailure.TokenUnreadable => WahooCheckOutcome.Disconnected,
                WahooFailure.Forbidden => WahooCheckOutcome.MissingPermission,
                WahooFailure.RateLimited => WahooCheckOutcome.RateLimited,
                _ => WahooCheckOutcome.Unavailable,
            };
        }
    }

    /// <summary>Removes the signed-in user's connection and returns whether Wahoo was deauthorized.</summary>
    public async Task<bool> DisconnectAsync(AthlifyDbContext db, int userId, CancellationToken cancellationToken)
    {
        var deauthorized = await TryDeauthorizeAsync(db, userId, cancellationToken)
            ?? throw DomainGraphQLException.Wahoo(DomainGraphQLException.WahooNotConnectedCode);
        await RemoveConnectionAsync(db, userId, cancellationToken);
        return deauthorized;
    }

    /// <summary>
    /// Best effort: null without a connection, false when Wahoo may still hold a grant for this user.
    /// </summary>
    public async Task<bool?> TryDeauthorizeAsync(AthlifyDbContext db, int userId, CancellationToken cancellationToken)
    {
        if (!await Owned(db, userId).AnyAsync(cancellationToken))
        {
            return null;
        }

        if (!settings.IsConfigured)
        {
            return false;
        }

        try
        {
            var accessToken = await GetAccessTokenAsync(db, userId, cancellationToken);
            await api.DeauthorizeAsync(accessToken, cancellationToken);
            return true;
        }
        catch (WahooApiException exception)
        {
            return exception.Failure == WahooFailure.Unauthorized;
        }
    }

    /// <summary>
    /// A usable access token, refreshed right before use when expired. A revoked or unreadable grant removes the
    /// connection.
    /// </summary>
    public async Task<string> GetAccessTokenAsync(AthlifyDbContext db, int userId, CancellationToken cancellationToken)
    {
        var gate = locks.For(userId);
        await gate.WaitAsync(cancellationToken);
        try
        {
            var connection = await Owned(db, userId).FirstOrDefaultAsync(cancellationToken)
                ?? throw DomainGraphQLException.Wahoo(DomainGraphQLException.WahooNotConnectedCode);
            await db.Entry(connection).ReloadAsync(cancellationToken);
            try
            {
                if (connection.TokenExpiresAt > Now() + ExpiryMargin)
                {
                    return cipher.Decrypt(connection.AccessToken);
                }

                var app = Decrypt(await RequireCredentialsAsync(db, userId, cancellationToken));
                var tokens = await api.RefreshAsync(app, cipher.Decrypt(connection.RefreshToken), cancellationToken);
                Store(connection, tokens);
                await db.SaveChangesAsync(cancellationToken);
                return tokens.AccessToken;
            }
            catch (WahooApiException exception)
                when (exception.Failure is WahooFailure.Unauthorized or WahooFailure.TokenUnreadable)
            {
                db.WahooConnections.Remove(connection);
                await db.SaveChangesAsync(cancellationToken);
                throw;
            }
        }
        finally
        {
            gate.Release();
        }
    }

    /// <summary>
    /// Runs a Wahoo request with the user's access token; a rejected token removes the connection.
    /// </summary>
    public async Task<T> CallAsync<T>(
        AthlifyDbContext db,
        int userId,
        Func<string, Task<T>> request,
        CancellationToken cancellationToken)
    {
        ThrowIfNotConfigured();
        var accessToken = await GetAccessTokenAsync(db, userId, cancellationToken);
        try
        {
            return await request(accessToken);
        }
        catch (WahooApiException exception) when (exception.Failure == WahooFailure.Unauthorized)
        {
            await RemoveConnectionAsync(db, userId, cancellationToken);
            throw;
        }
    }

    public string ErrorCode(WahooFailure failure, string unauthorizedCode) => failure switch
    {
        WahooFailure.Unauthorized or WahooFailure.TokenUnreadable => unauthorizedCode,
        WahooFailure.Forbidden => DomainGraphQLException.WahooScopeMissingCode,
        WahooFailure.RateLimited => DomainGraphQLException.WahooRateLimitedCode,
        _ => DomainGraphQLException.WahooUnavailableCode,
    };

    private async Task RemoveConnectionAsync(AthlifyDbContext db, int userId, CancellationToken cancellationToken)
    {
        db.WahooConnections.RemoveRange(await Owned(db, userId).ToListAsync(cancellationToken));
        await db.SaveChangesAsync(cancellationToken);
    }

    private Task<bool> IsConnectedAsync(AthlifyDbContext db, CancellationToken cancellationToken)
        => db.WahooConnections.AnyAsync(cancellationToken);

    private async Task<WahooCredentials> RequireCredentialsAsync(
        AthlifyDbContext db,
        int userId,
        CancellationToken cancellationToken)
        => await db.WahooCredentials
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .FirstOrDefaultAsync(c => c.UserId == userId, cancellationToken)
        ?? throw DomainGraphQLException.Wahoo(DomainGraphQLException.WahooCredentialsMissingCode);

    private WahooApp Decrypt(WahooCredentials credentials)
        => new(credentials.ClientId, cipher.Decrypt(credentials.ClientSecret));

    private async Task ThrowIfConnectedAsync(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        if (await IsConnectedAsync(db, cancellationToken))
        {
            throw DomainGraphQLException.Wahoo(DomainGraphQLException.WahooAlreadyConnectedCode);
        }
    }

    private void ThrowIfNotWebAddress(string redirectUri)
    {
        var errors = new ValidationErrors();
        errors.AddIf(
            redirectUri.Length > MaxRedirectUriLength
                || !Uri.TryCreate(redirectUri, UriKind.Absolute, out var uri)
                || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps),
            "The redirect URI must be a web address.",
            "redirectUri",
            "INVALID");
        errors.ThrowIfAny();
    }

    private IQueryable<WahooConnection> Owned(AthlifyDbContext db, int userId)
        => db.WahooConnections.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter]).Where(c => c.UserId == userId);

    private void Store(WahooConnection connection, WahooTokens tokens)
    {
        connection.AccessToken = cipher.Encrypt(tokens.AccessToken);
        connection.RefreshToken = cipher.Encrypt(tokens.RefreshToken);
        connection.TokenExpiresAt = Now() + tokens.Lifetime;
    }

    private DateTime Now() => timeProvider.GetUtcNow().UtcDateTime;

    private void ThrowIfNotConfigured()
    {
        if (!settings.IsConfigured)
        {
            throw DomainGraphQLException.Wahoo(DomainGraphQLException.WahooNotConfiguredCode);
        }
    }

    private GraphQLException ToError(WahooApiException exception)
        => DomainGraphQLException.Wahoo(ErrorCode(exception.Failure, DomainGraphQLException.WahooCredentialsRejectedCode));
}
