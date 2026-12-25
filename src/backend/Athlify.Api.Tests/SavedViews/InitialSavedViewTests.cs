using Athlify.Api.Domain.SavedViews;
using Athlify.Api.Domain.Users;
using Athlify.Model.Database;
using Athlify.Model.SavedViews;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Text.Json;
using static Athlify.Api.Tests.SavedViews.SavedViewGraphQl;

namespace Athlify.Api.Tests.SavedViews;

[Category("#Unit")]
[Category("Domain")]
public class InitialSavedViewTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly SavedViewGraphQl _savedViewGraphQl = new();

    private const string CreateUser = """
        mutation($input: CreateUserInput!) { createUser(input: $input) { id username } }
        """;

    private static readonly string[] GermanNames = ["42 Tage", "YTD", "1. Halbjahr", "2. Halbjahr", "Ganzes Jahr", "Alle Daten"];
    private static readonly string[] EnglishNames = ["42 days", "YTD", "First half", "Second half", "Full year", "All data"];

    /// <summary>The presets as the frontend reads them; its own tests use the same file.</summary>
    private static readonly JsonElement Fixture = JsonDocument
        .Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "initialPresets.fixture.json")))
        .RootElement;

    private static string PeriodAndGrouping(JsonElement view)
    {
        var filters = view.GetProperty("data").GetProperty("filters");
        return $"{filters.GetProperty("period").GetString()}/{filters.GetProperty("grouping").GetString()}";
    }

    private async Task<HttpClient> CreateUserThroughAdminAsync(string username, string language)
    {
        var admin = await CreateUserClientAsync("admin@example.com", UserRole.Admin);
        await _graphQl.DataAsync(admin, CreateUser, new
        {
            input = new { username, firstName = "Mia", lastName = "Meier", language, role = "USER", password = "secret-pass" },
        });
        return await ClientForAsync(username);
    }

    private async Task<HttpClient> ClientForAsync(string username)
    {
        var user = await GetUserAsync(username);
        var client = Factory.CreateClient();
        client.DefaultRequestHeaders.Add(TestCurrentUser.Header, user.Id.ToString());
        client.DefaultRequestHeaders.Add(TestAuthHandler.RoleHeader, nameof(UserRole.User));
        return client;
    }

    [Test]
    [Arguments("DE")]
    [Arguments("EN")]
    public async Task ANewUserStartsWithTheSixDashboardPresetsInTheirLanguage(string language)
    {
        var client = await CreateUserThroughAdminAsync("mia@example.com", language);

        var views = await _savedViewGraphQl.ListAsync(client, "DASHBOARD");

        var names = views.Select(v => v.GetProperty("name").GetString()!).ToList();
        await Assert.That(names).IsEquivalentTo(language == "EN" ? EnglishNames : GermanNames);
        await Assert.That(views.All(v => v.GetProperty("version").GetInt32() == InitialSavedViews.PayloadVersion)).IsTrue();
        foreach (var preset in Fixture.EnumerateArray())
        {
            var name = preset.GetProperty(language == "EN" ? "englishName" : "germanName").GetString();
            var view = views.Single(v => v.GetProperty("name").GetString() == name);
            await Assert.That(JsonElement.DeepEquals(view.GetProperty("data"), preset.GetProperty("data"))).IsTrue();
        }
    }

    [Test]
    [Arguments("DE", "Gravel,Indoor,Mountainbike,Strasse", "Erholung,Gruppenausfahrt,Pendeln,Rennen,Training,Urlaub",
        "Krankheit,Pause,Reparatur,Sonstiges,Sturz,Verletzung,Ziel")]
    [Arguments("EN", "Gravel,Indoor,Mountain,Road", "Commute,Group ride,Race,Recovery,Training,Vacation",
        "Break,Crash,Goal,Illness,Injury,Other,Repair")]
    public async Task ANewUserStartsWithTagsAndTypesInTheirLanguage(
        string language, string types, string tags, string eventTypes)
    {
        var client = await CreateUserThroughAdminAsync("mia@example.com", language);

        var data = await _graphQl.DataAsync(client, "query { activityTypes { nodes { name } } eventTypes { nodes { name } } tags { nodes { name } } }");

        var typeNodes = _graphQl.Nodes(data, "activityTypes");
        await Assert.That(string.Join(',', typeNodes.Select(t => t.GetProperty("name").GetString()))).IsEqualTo(types);
        await Assert.That(string.Join(',', _graphQl.Nodes(data, "tags").Select(t => t.GetProperty("name").GetString())))
            .IsEqualTo(tags);
        await Assert.That(string.Join(',', _graphQl.Nodes(data, "eventTypes").Select(t => t.GetProperty("name").GetString())))
            .IsEqualTo(eventTypes);
    }

    [Test]
    public async Task OnlyTheDashboardScopeIsSeeded()
    {
        var client = await CreateUserThroughAdminAsync("mia@example.com", "DE");

        await Assert.That((await _savedViewGraphQl.ListAsync(client, "ACTIVITIES")).Count).IsEqualTo(0);
        await Assert.That((await _savedViewGraphQl.ListAsync(client, "EVENTS")).Count).IsEqualTo(0);
        await Assert.That((await _savedViewGraphQl.ListAsync(client, "BODY_STATS")).Count).IsEqualTo(0);
    }

    [Test]
    public async Task ChangingOrDeletingAPresetDoesNotAffectAnotherUser()
    {
        var mia = await CreateUserThroughAdminAsync("mia@example.com", "DE");
        var noah = await CreateUserThroughAdminAsync("noah@example.com", "DE");
        var miasViews = await _savedViewGraphQl.ListAsync(mia, "DASHBOARD");
        var ytd = miasViews.Single(v => v.GetProperty("name").GetString() == "YTD");
        var fullYear = miasViews.Single(v => v.GetProperty("name").GetString() == "Ganzes Jahr");

        await _savedViewGraphQl.SaveAsync(mia, _savedViewGraphQl.Input(name: "YTD", scope: "DASHBOARD", data: new { filters = new { period = "ytd", grouping = "month" } }));
        await _graphQl.DataAsync(mia, DeleteMutation, new { id = fullYear.GetProperty("id").GetString() });
        var noahDeletes = (await _graphQl.DataAsync(noah, DeleteMutation, new { id = ytd.GetProperty("id").GetString() }))
            .GetProperty("deleteSavedView");

        await Assert.That(_graphQl.IsNull(noahDeletes)).IsTrue();
        var miasAfter = await _savedViewGraphQl.ListAsync(mia, "DASHBOARD");
        var noahsAfter = await _savedViewGraphQl.ListAsync(noah, "DASHBOARD");
        await Assert.That(miasAfter.Count).IsEqualTo(5);
        await Assert.That(PeriodAndGrouping(miasAfter.Single(v => v.GetProperty("name").GetString() == "YTD")))
            .IsEqualTo("ytd/month");
        await Assert.That(noahsAfter.Count).IsEqualTo(6);
        await Assert.That(noahsAfter.Select(PeriodAndGrouping))
            .Contains("ytd/week").And.Contains("fullYear/month");
    }

    [Test]
    public async Task ADeletedPresetIsNotAddedAgain()
    {
        var mia = await CreateUserThroughAdminAsync("mia@example.com", "DE");
        var views = await _savedViewGraphQl.ListAsync(mia, "DASHBOARD");
        foreach (var view in views)
        {
            await _graphQl.DataAsync(mia, DeleteMutation, new { id = view.GetProperty("id").GetString() });
        }

        await _savedViewGraphQl.SaveAsync(mia, _savedViewGraphQl.Input(name: "Mine", scope: "DASHBOARD"));

        var names = (await _savedViewGraphQl.ListAsync(mia, "DASHBOARD")).Select(v => v.GetProperty("name").GetString()!).ToList();
        await Assert.That(names).IsEquivalentTo(["Mine"]);
    }

    [Test]
    public async Task TheDevelopmentAccountsStartWithThePresetsToo()
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var options = new DevelopmentUserOptions
        {
            Username = "dev-admin",
            RegularUser = new DevelopmentRegularUserOptions { Username = "dev-user" },
        };

        await scope.ServiceProvider.GetRequiredService<DevelopmentUserProvisioner>().EnsureAsync(db, options);
        await scope.ServiceProvider.GetRequiredService<DevelopmentUserProvisioner>().EnsureAsync(db, options);

        var users = await Factory.Services.GetRequiredService<AdminUsers>().All(db)
            .Where(u => u.Username == "dev-admin" || u.Username == "dev-user").ToListAsync();
        foreach (var user in users)
        {
            var views = await db.SavedViews.IgnoreQueryFilters([AthlifyDbContext.OwnerFilter])
                .Where(v => v.UserId == user.Id).ToListAsync();
            await Assert.That(views.Count).IsEqualTo(6);
            await Assert.That(views.All(v => v.Scope == SavedViewScope.Dashboard)).IsTrue();
            await Assert.That(views.Select(v => v.Name)).IsEquivalentTo(EnglishNames);
        }

        await Assert.That(users.Count).IsEqualTo(2);
    }

    [Test]
    public async Task EveryPresetFitsTheSavedViewRules()
    {
        var initial = new InitialSavedViews();
        var validation = new SavedViewValidation();

        foreach (var preset in initial.Presets)
        {
            foreach (var name in new[] { preset.GermanName, preset.EnglishName })
            {
                validation.ThrowIfInvalid(new SavedViewInput
                {
                    Scope = SavedViewScope.Dashboard,
                    Name = name,
                    Version = InitialSavedViews.PayloadVersion,
                    Data = JsonSerializer.Deserialize<JsonElement>(initial.DataOf(preset)),
                });
            }
        }

        await Assert.That(initial.Presets.Count).IsLessThanOrEqualTo(SavedViewValidation.MaxViewsPerScope);
    }
}
