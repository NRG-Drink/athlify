using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Users;
using Athlify.Model.Auth;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Identity;

namespace Athlify.Api.Tests.Users;

[Category("#Unit")]
[Category("Auth")]
public class UserMutationTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();

    private const string UpdateMe = """
        mutation($input: UpdateMeInput!) {
          updateMe(input: $input) { username role firstName lastName language }
        }
        """;

    private static readonly TestHashService Hasher = new();

    [Test]
    public async Task UpdateMeChangesNameAndLanguage()
    {
        var client = await CreateUserClientAsync();

        var me = (await _graphQl.DataAsync(client, UpdateMe, new
        {
            input = new { firstName = "  Luca ", lastName = "Rossi", language = "EN" },
        })).GetProperty("updateMe");

        await Assert.That(me.GetProperty("firstName").GetString()).IsEqualTo("Luca");
        await Assert.That(me.GetProperty("lastName").GetString()).IsEqualTo("Rossi");
        await Assert.That(me.GetProperty("language").GetString()).IsEqualTo("EN");
        var stored = await GetUserAsync("luca@example.com");
        await Assert.That(stored.FirstName).IsEqualTo("Luca");
        await Assert.That(stored.Language).IsEqualTo(Language.En);
    }

    [Test]
    public async Task UpdateMeKeepsOmittedFields()
    {
        var client = await CreateUserClientAsync();

        await _graphQl.DataAsync(client, UpdateMe, new { input = new { language = "EN" } });

        var stored = await GetUserAsync("luca@example.com");
        await Assert.That(stored.FirstName).IsEqualTo("Test");
        await Assert.That(stored.LastName).IsEqualTo("luca@example.com");
        await Assert.That(stored.Language).IsEqualTo(Language.En);
    }

    [Test]
    public async Task UpdateMeDoesNotTouchOtherUsers()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        await CreateUserClientAsync("mia@example.com");

        await _graphQl.DataAsync(luca, UpdateMe, new { input = new { firstName = "Changed", language = "EN" } });

        var mia = await GetUserAsync("mia@example.com");
        await Assert.That(mia.FirstName).IsEqualTo("Test");
        await Assert.That(mia.Language).IsEqualTo(Language.De);
    }

    [Test]
    public async Task UpdateMeStoresTheBodyStatsChartMetrics()
    {
        var client = await CreateUserClientAsync();

        var me = (await _graphQl.DataAsync(client, "mutation($input: UpdateMeInput!) { updateMe(input: $input) { bodyStatsChartMetrics } }", new
        {
            input = new { bodyStatsChartMetrics = new[] { "weight", "boneMass" } },
        })).GetProperty("updateMe");

        await Assert.That(me.GetProperty("bodyStatsChartMetrics").EnumerateArray().Select(m => m.GetString()!).ToArray())
            .IsEquivalentTo(["weight", "boneMass"]);
        await Assert.That((await GetUserAsync("luca@example.com")).BodyStatsChartMetrics).IsEquivalentTo(["weight", "boneMass"]);
    }

    [Test]
    public async Task UpdateMeKeepsTheBodyStatsChartMetricsWhenOmitted()
    {
        var client = await CreateUserClientAsync();
        await _graphQl.DataAsync(client, UpdateMe, new { input = new { bodyStatsChartMetrics = new[] { "boneMass" } } });

        await _graphQl.DataAsync(client, UpdateMe, new { input = new { firstName = "Luca" } });

        await Assert.That((await GetUserAsync("luca@example.com")).BodyStatsChartMetrics).IsEquivalentTo(["boneMass"]);
    }

    [Test]
    [Arguments("")]
    [Arguments("nonsense")]
    [Arguments("weight,weight")]
    public async Task UpdateMeRejectsInvalidBodyStatsChartMetrics(string commaSeparatedMetrics)
    {
        var client = await CreateUserClientAsync();
        var metrics = commaSeparatedMetrics.Split(',', StringSplitOptions.RemoveEmptyEntries);

        var root = await _graphQl.PostAsync(client, UpdateMe, new { input = new { bodyStatsChartMetrics = metrics } });

        await _graphQl.AssertValidationErrorAsync(root, "bodyStatsChartMetrics");
        await Assert.That((await GetUserAsync("luca@example.com")).BodyStatsChartMetrics).IsEmpty();
    }

    [Test]
    public async Task UpdateMeKeepsRoleAndUsername()
    {
        var client = await CreateUserClientAsync("luca@example.com", UserRole.User);

        var me = (await _graphQl.DataAsync(client, UpdateMe, new { input = new { firstName = "Luca" } })).GetProperty("updateMe");

        await Assert.That(me.GetProperty("username").GetString()).IsEqualTo("luca@example.com");
        await Assert.That(me.GetProperty("role").GetString()).IsEqualTo("USER");
    }

    [Test]
    [Arguments("id")]
    [Arguments("userId")]
    [Arguments("role")]
    [Arguments("username")]
    public async Task UpdateMeInputHasNoIdRoleOrUsername(string field)
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, UpdateMe, new { input = new Dictionary<string, object> { [field] = "1" } });

        await Assert.That(root.TryGetProperty("errors", out _)).IsTrue();
    }

    [Test]
    [Arguments("firstName", "  ")]
    [Arguments("lastName", "")]
    public async Task UpdateMeRejectsBlankNames(string field, string value)
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, UpdateMe, new { input = new Dictionary<string, object> { [field] = value } });

        await _graphQl.AssertValidationErrorAsync(root, field);
        await Assert.That((await GetUserAsync("luca@example.com")).FirstName).IsEqualTo("Test");
    }

    [Test]
    public async Task UpdateMeRejectsOverlongNames()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, UpdateMe, new
        {
            input = new { firstName = new string('a', UpdateMeValidation.MaxNameLength + 1) },
        });

        await _graphQl.AssertValidationRuleAsync(root, "firstName", ValidationErrors.TooLongRule, UpdateMeValidation.MaxNameLength);
    }

    [Test]
    public async Task UpdateMeRejectsUnsupportedLanguage()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, UpdateMe, new { input = new { language = "FR" } });

        await Assert.That(root.TryGetProperty("errors", out _)).IsTrue();
        await Assert.That((await GetUserAsync("luca@example.com")).Language).IsEqualTo(Language.De);
    }

    [Test]
    public async Task UpdateMeRequiresSignIn()
    {
        var anonymous = Factory.CreateClient();

        var root = await _graphQl.PostAsync(anonymous, UpdateMe, new { input = new { firstName = "Nobody" } });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.NotAuthenticatedCode);
    }

    [Test]
    public async Task ChangePasswordStoresNewHashAndRevokesAllTokens()
    {
        var client = await CreateUserClientAsync();
        var userId = await SetPasswordAsync("luca@example.com", "old-secret");
        await AddRefreshTokensAsync(userId, count: 2);

        await _graphQl.DataAsync(client, UpdateMe, new
        {
            input = new { passwordChange = new { currentPassword = "old-secret", newPassword = "new-secret" } },
        });

        var stored = await GetUserAsync("luca@example.com");
        await Assert.That(Hasher.VerifyPassword("new-secret", stored.PasswordHash)).IsEqualTo(PasswordVerificationResult.Success);
        await Assert.That(Hasher.VerifyPassword("old-secret", stored.PasswordHash)).IsEqualTo(PasswordVerificationResult.Failed);
        var tokens = await GetRefreshTokensAsync(userId);
        await Assert.That(tokens.All(t => t.Revoked is not null)).IsTrue();
        await Assert.That(tokens.All(t => t.ReasonRevoked == RefreshToken.RevokeReason.PasswordChanged)).IsTrue();
    }

    [Test]
    public async Task ChangePasswordLeavesOtherUsersTokensAlone()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        await CreateUserClientAsync("mia@example.com");
        await SetPasswordAsync("luca@example.com", "old-secret");
        var miaId = (await GetUserAsync("mia@example.com")).Id;
        await AddRefreshTokensAsync(miaId, count: 1);

        await _graphQl.DataAsync(luca, UpdateMe, new
        {
            input = new { passwordChange = new { currentPassword = "old-secret", newPassword = "new-secret" } },
        });

        var tokens = await GetRefreshTokensAsync(miaId);
        await Assert.That(tokens.All(t => t.Revoked is null)).IsTrue();
    }

    [Test]
    public async Task ChangePasswordRequiresCurrentPassword()
    {
        var client = await CreateUserClientAsync();
        await SetPasswordAsync("luca@example.com", "old-secret");
        var before = (await GetUserAsync("luca@example.com")).PasswordHash;

        var root = await _graphQl.PostAsync(client, UpdateMe, new
        {
            input = new
            {
                firstName = "Changed",
                passwordChange = new { currentPassword = "wrong", newPassword = "new-secret" },
            },
        });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.CurrentPasswordIncorrectCode);
        var stored = await GetUserAsync("luca@example.com");
        await Assert.That(stored.PasswordHash).IsEqualTo(before);
        await Assert.That(stored.FirstName).IsEqualTo("Test");
    }

    [Test]
    public async Task ChangePasswordFailsForAccountWithoutPassword()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, UpdateMe, new
        {
            input = new { passwordChange = new { currentPassword = "anything", newPassword = "new-secret" } },
        });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.CurrentPasswordIncorrectCode);
        await Assert.That((await GetUserAsync("luca@example.com")).PasswordHash).IsNull();
    }

    [Test]
    public async Task ChangePasswordRejectsEmptyNewPassword()
    {
        var client = await CreateUserClientAsync();
        await SetPasswordAsync("luca@example.com", "old-secret");

        var root = await _graphQl.PostAsync(client, UpdateMe, new
        {
            input = new { passwordChange = new { currentPassword = "old-secret", newPassword = "  " } },
        });

        await _graphQl.AssertValidationErrorAsync(root, "newPassword");
        var stored = await GetUserAsync("luca@example.com");
        await Assert.That(Hasher.VerifyPassword("old-secret", stored.PasswordHash)).IsEqualTo(PasswordVerificationResult.Success);
    }

    [Test]
    public async Task ChangePasswordRejectsNewPasswordShorterThanTheAdminRule()
    {
        var client = await CreateUserClientAsync();
        await SetPasswordAsync("luca@example.com", "old-secret");

        var root = await _graphQl.PostAsync(client, UpdateMe, new
        {
            input = new { passwordChange = new { currentPassword = "old-secret", newPassword = "short" } },
        });

        await _graphQl.AssertValidationErrorAsync(root, "newPassword");
        var stored = await GetUserAsync("luca@example.com");
        await Assert.That(Hasher.VerifyPassword("old-secret", stored.PasswordHash)).IsEqualTo(PasswordVerificationResult.Success);
    }

    [Test]
    public async Task PasswordIsNeverReturnedOrStoredInPlainText()
    {
        var client = await CreateUserClientAsync();
        await SetPasswordAsync("luca@example.com", "old-secret");

        var schemaRoot = await _graphQl.PostAsync(client, "mutation { updateMe(input: {}) { passwordHash } }");
        await _graphQl.DataAsync(client, UpdateMe, new
        {
            input = new { passwordChange = new { currentPassword = "old-secret", newPassword = "new-secret" } },
        });

        await Assert.That(schemaRoot.TryGetProperty("errors", out _)).IsTrue();
        var stored = await GetUserAsync("luca@example.com");
        await Assert.That(stored.PasswordHash).IsNotEqualTo("new-secret");
        await Assert.That(stored.PasswordHash).IsNotNull();
    }
}
