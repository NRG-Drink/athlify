using System.Security.Cryptography;
using System.Text;
using Athlify.Api.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Athlify.Model.Database;
using Athlify.Model.Users;

namespace Athlify.Api.Domain.Auth;

/// <summary>
/// Whether the first Administrator exists and the one-time setup token that protects the first-run setup. The
/// state is derived from the data: an instance is initialized once an Administrator exists, and that answer is kept
/// in memory because it can only change from <c>false</c> to <c>true</c>. The token lives in memory only and is
/// generated again on every start while the instance is not initialized.
/// </summary>
public sealed class SetupState(ILogger<SetupState> logger)
{
    private const int TokenBytes = 32;

    private volatile bool _initialized;
    private volatile string? _token = NewToken();

    /// <summary>The current setup token, or <c>null</c> once the instance is initialized.</summary>
    public string? Token => _token;

    /// <summary>
    /// Reads the state at startup. When the database cannot be read yet, the token is logged anyway: the setup
    /// opens as soon as the database answers, and the token is useless once an Administrator exists.
    /// </summary>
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

    /// <summary>Answers from memory once initialized; before that it asks the database every time.</summary>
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

    public Task<bool> AdminExistsAsync(AthlifyDbContext db, CancellationToken cancellationToken) =>
        db.Users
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
        if (expected is null || string.IsNullOrEmpty(candidate))
        {
            return false;
        }

        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(expected),
            Encoding.UTF8.GetBytes(candidate.Trim()));
    }

    private static string NewToken() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(TokenBytes))
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
}
