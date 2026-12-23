using Athlify.Api.Domain.Users;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Auth;

/// <summary>Creates the first Administrator while none exists.</summary>
public sealed class FirstAdminCreator(
    SetupState setupState,
    IHashService hashService,
    NewUserSetup newUserSetup,
    ILogger<FirstAdminCreator> logger)
{
    /// <summary>Key of the PostgreSQL advisory lock that serializes the first-run setup.</summary>
    private const long AdvisoryLockKey = 1010101;

    private readonly SemaphoreSlim _gate = new(1, 1);

    public async Task<FirstAdminResult> CreateAsync(
        AthlifyDbContext db,
        CreateUserInput input,
        CancellationToken cancellationToken)
    {
        var username = input.Username.Trim();
        var user = new User
        {
            Username = username,
            FirstName = input.FirstName.Trim(),
            LastName = input.LastName.Trim(),
            Language = input.Language ?? Language.De,
            Role = UserRole.Admin,
            PasswordHash = hashService.HashPassword(input.Password),
        };

        var outcome = FirstAdminResult.Created;
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var saved = await newUserSetup.TrySaveNewUserAsync(db, user, async (context, token) =>
            {
                if (context.Database.IsNpgsql())
                {
                    await context.Database.ExecuteSqlRawAsync($"SELECT pg_advisory_xact_lock({AdvisoryLockKey})", token);
                }

                if (await setupState.AdminExistsAsync(context, token))
                {
                    outcome = FirstAdminResult.AlreadyInitialized;
                    return false;
                }

                if (await UsernameExistsAsync(context, username, token))
                {
                    outcome = FirstAdminResult.UsernameTaken;
                    return false;
                }

                return true;
            }, cancellationToken);

            if (!saved)
            {
                return outcome;
            }

            logger.FirstAdminCreated(user.Id);
            return FirstAdminResult.Created;
        }
        catch (DbUpdateException)
        {
            db.ChangeTracker.Clear();
            if (await UsernameExistsAsync(db, username, cancellationToken))
            {
                return FirstAdminResult.UsernameTaken;
            }

            throw;
        }
        finally
        {
            _gate.Release();
        }
    }

    private static Task<bool> UsernameExistsAsync(AthlifyDbContext db, string username, CancellationToken cancellationToken)
        => db.Users
            .IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
            .AnyAsync(u => u.Username == username, cancellationToken);
}
