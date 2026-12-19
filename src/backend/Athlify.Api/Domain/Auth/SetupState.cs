using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text;

namespace Athlify.Api.Domain.Auth;

/// <summary>Whether the first Administrator exists, and the one-time setup token.</summary>
public sealed class SetupState(ILogger<SetupState> logger)
{
    private const int TokenBytes = 32;

    private volatile bool _initialized;
    private volatile string? _token = NewToken();

    /// <summary>The current setup token, or <c>null</c> once the instance is initialized.</summary>
    public string? Token => _token;

    public async Task InitializeAsync(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        try
        {
            if (await IsInitializedAsync(db, cancellationToken))
            {
                return;
            }
        }
        catch (Exception exception) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning(exception, "The setup state could not be read at startup.");
        }

        logger.LogWarning(
            "Athlify has no Administrator yet. Open the application and enter this setup token to create the first Administrator: {SetupToken} " +
            "The token changes with every start and stops working once the setup is complete.",
            _token);
    }

    public async Task<bool> IsInitializedAsync(AthlifyDbContext db, CancellationToken cancellationToken)
    {
        if (_initialized)
        {
            return true;
        }

        if (await AdminExistsAsync(db, cancellationToken))
        {
            MarkInitialized();
        }

        return _initialized;
    }

    public Task<bool> AdminExistsAsync(AthlifyDbContext db, CancellationToken cancellationToken)
        => db.Users
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .AnyAsync(u => u.Role == UserRole.Admin, cancellationToken);

    public void MarkInitialized()
    {
        _initialized = true;
        _token = null;
    }

    public bool MatchesToken(string? candidate)
    {
        var expected = _token;
        return expected is null || string.IsNullOrEmpty(candidate)
            ? false
            : CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(expected),
            Encoding.UTF8.GetBytes(candidate.Trim()));
    }

    private static string NewToken()
        => Convert.ToBase64String(RandomNumberGenerator.GetBytes(TokenBytes))
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
}
