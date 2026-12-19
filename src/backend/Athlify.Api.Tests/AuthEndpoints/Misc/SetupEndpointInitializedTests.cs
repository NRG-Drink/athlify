using Athlify.Api.Domain.Auth;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Net;
using System.Net.Http.Json;

namespace Athlify.Api.Tests.AuthEndpoints.Misc;

[Category("Auth")]
[ClassDataSource<AuthApiTestFixture<InitializedInstanceFactory>>(Shared = SharedType.None)]
public sealed class SetupEndpointInitializedTests(AuthApiTestFixture<InitializedInstanceFactory> fixture)
{
    [Test]
    public async Task Status_OnAnInitializedInstance_ReportsInitializedAndHasNoToken()
    {
        var status = await fixture.Client.GetFromJsonAsync<SetupStatusResponse>("/auth/setup/status");

        await Assert.That(status!.Initialized).IsTrue();
        await Assert.That(fixture.Factory.Services.GetRequiredService<SetupState>().Token).IsNull();
    }

    [Test]
    public async Task Status_OnceInitialized_DoesNotAskTheDatabaseAgain()
    {
        await fixture.Client.GetAsync("/auth/setup/status");
        await using (var db = fixture.Factory.DbFactory())
        {
            await db.Users.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter]).ExecuteDeleteAsync();
        }

        var status = await fixture.Client.GetFromJsonAsync<SetupStatusResponse>("/auth/setup/status");

        await Assert.That(status!.Initialized).IsTrue();
    }

    [Test]
    public async Task Setup_OnAnInitializedInstance_IsRejectedWhateverTheToken()
    {
        using var response = await fixture.Client.PostAsJsonAsync("/auth/setup", new
        {
            token = "anything",
            username = "ada",
            firstName = "Ada",
            lastName = "Lovelace",
            password = "a-long-enough-password",
        });

        await Assert.That(response.StatusCode).IsEqualTo(HttpStatusCode.Conflict);
    }
}
