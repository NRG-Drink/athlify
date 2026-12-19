using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Common;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Domain.Users;

[MutationType]
public sealed partial class UserMutation(UpdateMeValidation updateMeValidation, ILogger<UserMutation> logger)
{
    public async Task<User> UpdateMe(
        UpdateMeInput input,
        ICurrentUser currentUser,
        AthlifyDbContext db,
        IHashService hashService,
        PasswordChangeCommit passwordChangeCommit,
        IpService ipService,
        IHttpContextAccessor httpContextAccessor,
        CancellationToken cancellationToken)
    {
        var userId = currentUser.UserId ?? throw DomainGraphQLException.NotAuthenticated();
        updateMeValidation.ThrowIfInvalid(input);

        var user = await db.Users.SingleAsync(u => u.Id == userId, cancellationToken);

        var change = input.PasswordChange;
        if (change is not null
            && hashService.VerifyPassword(change.CurrentPassword, user.PasswordHash) == PasswordVerificationResult.Failed)
        {
            throw DomainGraphQLException.CurrentPasswordIncorrect();
        }

        user.FirstName = input.FirstName?.Trim() ?? user.FirstName;
        user.LastName = input.LastName?.Trim() ?? user.LastName;
        if (input.Language is { } language)
        {
            user.Language = language;
        }

        if (input.BodyStatsChartMetrics is { } chartMetrics)
        {
            user.BodyStatsChartMetrics = chartMetrics;
        }

        if (change is null)
        {
            await db.SaveChangesAsync(cancellationToken);
            return user;
        }

        var verifiedHash = user.PasswordHash;
        user.PasswordHash = hashService.HashPassword(change.NewPassword);
        var saved = await passwordChangeCommit.TrySaveAndRevokeSessionsAsync(
            db, userId, ipService.GetIpAddress(httpContextAccessor.HttpContext), verifiedHash, cancellationToken);
        if (!saved)
        {
            throw DomainGraphQLException.CurrentPasswordIncorrect();
        }

        logger.PasswordChanged(userId);
        return user;
    }
}
