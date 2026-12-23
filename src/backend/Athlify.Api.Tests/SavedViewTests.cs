using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.SavedViews;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Athlify.Model.SavedViews;
using static Athlify.Api.Tests.GraphQl;
using static Athlify.Api.Tests.SavedViewGraphQl;

namespace Athlify.Api.Tests;

public class SavedViewTests : WebApiTestBase
{
    [Test]
    public async Task SaveCreatesAViewAndReturnsThePayloadUnchanged()
    {
        var client = await CreateUserClientAsync();

        var saved = await SaveAsync(client, Input(data: new { search = "from=2026-01-01", nested = new { flag = true } }));

        await Assert.That(saved.GetProperty("name").GetString()).IsEqualTo("Long rides");
        await Assert.That(saved.GetProperty("scope").GetString()).IsEqualTo("ACTIVITIES");
        await Assert.That(saved.GetProperty("version").GetInt32()).IsEqualTo(1);
        var data = saved.GetProperty("data");
        await Assert.That(data.GetProperty("search").GetString()).IsEqualTo("from=2026-01-01");
        await Assert.That(data.GetProperty("nested").GetProperty("flag").GetBoolean()).IsTrue();
    }

    [Test]
    public async Task ListReturnsOnlyTheViewsOfTheScopeInCreationOrder()
    {
        var client = await CreateUserClientAsync();
        await SaveAsync(client, Input(name: "First"));
        await SaveAsync(client, Input(name: "Second"));
        await SaveAsync(client, Input(name: "Weekly", scope: "DASHBOARD"));

        var activities = (await ListAsync(client)).Select(v => v.GetProperty("name").GetString()).ToList();
        var dashboard = (await ListAsync(client, "DASHBOARD")).Select(v => v.GetProperty("name").GetString()).ToList();

        await Assert.That(string.Join(",", activities)).IsEqualTo("First,Second");
        await Assert.That(string.Join(",", dashboard)).IsEqualTo("Weekly");
    }

    [Test]
    public async Task SaveWithAnExistingNameReplacesThatView()
    {
        var client = await CreateUserClientAsync();
        var first = await SaveAsync(client, Input(data: new { query = "old" }));

        var second = await SaveAsync(client, Input(name: "  Long rides ", version: 2, data: new { query = "new" }));

        await Assert.That(second.GetProperty("id").GetString()).IsEqualTo(first.GetProperty("id").GetString());
        await Assert.That(second.GetProperty("version").GetInt32()).IsEqualTo(2);
        await Assert.That(second.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("new");
        await Assert.That((await ListAsync(client)).Count).IsEqualTo(1);
    }

    [Test]
    public async Task DeleteRemovesTheView()
    {
        var client = await CreateUserClientAsync();
        var id = (await SaveAsync(client, Input())).GetProperty("id").GetString();

        var deleted = (await DataAsync(client, DeleteMutation, new { id })).GetProperty("deleteSavedView");

        await Assert.That(deleted.GetString()).IsEqualTo(id);
        await Assert.That((await ListAsync(client)).Count).IsEqualTo(0);
    }

    [Test]
    public async Task AnotherUserCanNeitherSeeNorChangeNorDeleteAView()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var id = (await SaveAsync(luca, Input(data: new { query = "luca" }))).GetProperty("id").GetString();

        var miasViews = await ListAsync(mia);
        var miasSave = await SaveAsync(mia, Input(data: new { query = "mia" }));
        var miasDelete = (await DataAsync(mia, DeleteMutation, new { id })).GetProperty("deleteSavedView");

        await Assert.That(miasViews.Count).IsEqualTo(0);
        await Assert.That(miasSave.GetProperty("id").GetString()).IsNotEqualTo(id);
        await Assert.That(IsNull(miasDelete)).IsTrue();
        var lucasViews = await ListAsync(luca);
        await Assert.That(lucasViews.Count).IsEqualTo(1);
        await Assert.That(lucasViews[0].GetProperty("data").GetProperty("query").GetString()).IsEqualTo("luca");
    }

    [Test]
    public async Task AnonymousCallsAreRejected()
    {
        var anonymous = Factory.CreateClient();

        var list = await PostAsync(anonymous, ListQuery, new { scope = "EVENTS" });
        var save = await PostAsync(anonymous, SaveMutation, new { input = Input() });

        await Assert.That(ErrorCodes(list)).Contains(DomainErrors.NotAuthenticatedCode);
        await Assert.That(ErrorCodes(save)).Contains(DomainErrors.NotAuthenticatedCode);
    }

    [Test]
    [Arguments("")]
    [Arguments("   ")]
    public async Task SaveRejectsAMissingName(string name)
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, SaveMutation, new { input = Input(name: name) });

        await AssertValidationRuleAsync(root, "name", null);
        await Assert.That((await ListAsync(client)).Count).IsEqualTo(0);
    }

    [Test]
    public async Task SaveRejectsATooLongName()
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, SaveMutation,
            new { input = Input(name: new string('x', SavedView.MaxNameLength + 1)) });

        await AssertValidationRuleAsync(root, "name", ValidationErrors.TooLongRule, SavedView.MaxNameLength);
    }

    [Test]
    public async Task SaveRejectsAVersionBelowOne()
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, SaveMutation, new { input = Input(version: 0) });

        await AssertValidationRuleAsync(root, "version", SavedViewValidation.VersionNotPositiveRule);
    }

    [Test]
    public async Task SaveRejectsDataThatIsNotAnObject()
    {
        var client = await CreateUserClientAsync();

        var array = await PostAsync(client, SaveMutation, new { input = Input(data: new[] { 1, 2 }) });
        var text = await PostAsync(client, SaveMutation, new { input = Input(data: "view") });

        await AssertValidationRuleAsync(array, "data", SavedViewValidation.NotObjectRule);
        await AssertValidationRuleAsync(text, "data", SavedViewValidation.NotObjectRule);
        await Assert.That((await ListAsync(client)).Count).IsEqualTo(0);
    }

    [Test]
    public async Task SaveRejectsOversizedData()
    {
        var client = await CreateUserClientAsync();

        var root = await PostAsync(client, SaveMutation,
            new { input = Input(data: new { query = new string('x', SavedViewValidation.MaxDataBytes) }) });

        await AssertValidationRuleAsync(root, "data", SavedViewValidation.TooLargeRule);
        await Assert.That((await ListAsync(client)).Count).IsEqualTo(0);
    }

    [Test]
    public async Task SaveRejectsANewViewWhenTheScopeIsFull()
    {
        var client = await CreateUserClientAsync();
        for (var i = 0; i < SavedViewValidation.MaxViewsPerScope; i++)
        {
            await SaveAsync(client, Input(name: $"View {i}"));
        }

        var full = await PostAsync(client, SaveMutation, new { input = Input(name: "One too many") });
        var replaced = await SaveAsync(client, Input(name: "View 0", data: new { query = "still allowed" }));
        var otherScope = await SaveAsync(client, Input(name: "One too many", scope: "EVENTS"));

        await AssertValidationRuleAsync(full, "name", SavedViewValidation.LimitReachedRule);
        await Assert.That(replaced.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("still allowed");
        await Assert.That(otherScope.GetProperty("scope").GetString()).IsEqualTo("EVENTS");
    }

    [Test]
    public async Task UpdateReplacesThePayloadButKeepsIdAndName()
    {
        var client = await CreateUserClientAsync();
        var saved = await SaveAsync(client, Input(data: new { query = "old" }));
        var id = saved.GetProperty("id").GetString();

        var root = await DataAsync(client, UpdateMutation, new { id, input = UpdateInput(2, new { query = "new" }) });

        var updated = root.GetProperty("updateSavedView");
        await Assert.That(updated.GetProperty("id").GetString()).IsEqualTo(id);
        await Assert.That(updated.GetProperty("name").GetString()).IsEqualTo("Long rides");
        await Assert.That(updated.GetProperty("version").GetInt32()).IsEqualTo(2);
        await Assert.That(updated.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("new");
        await Assert.That((await ListAsync(client)).Count).IsEqualTo(1);
    }

    [Test]
    public async Task UpdateRejectsAnInvalidPayloadAndKeepsTheStoredOne()
    {
        var client = await CreateUserClientAsync();
        var id = (await SaveAsync(client, Input(data: new { query = "old" }))).GetProperty("id").GetString();

        var version = await PostAsync(client, UpdateMutation, new { id, input = UpdateInput(version: 0) });
        var notObject = await PostAsync(client, UpdateMutation, new { id, input = UpdateInput(data: new[] { 1 }) });
        var tooLarge = await PostAsync(client, UpdateMutation,
            new { id, input = UpdateInput(data: new { query = new string('x', SavedViewValidation.MaxDataBytes) }) });

        await AssertValidationRuleAsync(version, "version", SavedViewValidation.VersionNotPositiveRule);
        await AssertValidationRuleAsync(notObject, "data", SavedViewValidation.NotObjectRule);
        await AssertValidationRuleAsync(tooLarge, "data", SavedViewValidation.TooLargeRule);
        var stored = (await ListAsync(client)).Single();
        await Assert.That(stored.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("old");
    }

    [Test]
    public async Task UpdateWithANameRenamesAndReplacesThePayloadTogether()
    {
        var client = await CreateUserClientAsync();
        var id = (await SaveAsync(client, Input(data: new { query = "old" }))).GetProperty("id").GetString();

        var root = await DataAsync(client, UpdateMutation,
            new { id, input = UpdateInput(data: new { query = "new" }, name: "  Short rides ") });

        var updated = root.GetProperty("updateSavedView");
        await Assert.That(updated.GetProperty("name").GetString()).IsEqualTo("Short rides");
        await Assert.That(updated.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("new");
        await Assert.That((await ListAsync(client)).Count).IsEqualTo(1);
    }

    [Test]
    public async Task UpdateWithItsOwnNameSucceeds()
    {
        var client = await CreateUserClientAsync();
        var id = (await SaveAsync(client, Input())).GetProperty("id").GetString();

        var root = await DataAsync(client, UpdateMutation, new { id, input = UpdateInput(name: "Long rides") });

        await Assert.That(root.GetProperty("updateSavedView").GetProperty("name").GetString()).IsEqualTo("Long rides");
    }

    [Test]
    public async Task UpdateWithANameOfAnotherViewInTheScopeIsRejectedAndChangesNothing()
    {
        var client = await CreateUserClientAsync();
        await SaveAsync(client, Input(name: "Taken"));
        var id = (await SaveAsync(client, Input(name: "Other", data: new { query = "old" }))).GetProperty("id").GetString();

        var root = await PostAsync(client, UpdateMutation,
            new { id, input = UpdateInput(data: new { query = "new" }, name: "Taken") });

        await AssertValidationRuleAsync(root, "name", SavedViewValidation.NameTakenRule);
        var other = (await ListAsync(client)).Single(v => v.GetProperty("name").GetString() == "Other");
        await Assert.That(other.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("old");
    }

    [Test]
    public async Task UpdateWithANameUsedInAnotherScopeIsAllowed()
    {
        var client = await CreateUserClientAsync();
        await SaveAsync(client, Input(name: "Weekly", scope: "DASHBOARD"));
        var id = (await SaveAsync(client, Input(name: "Other"))).GetProperty("id").GetString();

        var root = await DataAsync(client, UpdateMutation, new { id, input = UpdateInput(name: "Weekly") });

        await Assert.That(root.GetProperty("updateSavedView").GetProperty("name").GetString()).IsEqualTo("Weekly");
    }

    [Test]
    [Arguments("")]
    [Arguments("   ")]
    public async Task UpdateRejectsAMissingName(string name)
    {
        var client = await CreateUserClientAsync();
        var id = (await SaveAsync(client, Input())).GetProperty("id").GetString();

        var root = await PostAsync(client, UpdateMutation, new { id, input = UpdateInput(name: name) });

        await AssertValidationRuleAsync(root, "name", null);
    }

    [Test]
    public async Task UpdateRejectsATooLongName()
    {
        var client = await CreateUserClientAsync();
        var id = (await SaveAsync(client, Input())).GetProperty("id").GetString();

        var root = await PostAsync(client, UpdateMutation,
            new { id, input = UpdateInput(name: new string('x', SavedView.MaxNameLength + 1)) });

        await AssertValidationRuleAsync(root, "name", ValidationErrors.TooLongRule, SavedView.MaxNameLength);
    }

    [Test]
    public async Task AnotherUserCannotUpdateOrRenameAView()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var id = (await SaveAsync(luca, Input(data: new { query = "luca" }))).GetProperty("id").GetString();

        var update = await DataAsync(mia, UpdateMutation, new { id, input = UpdateInput(name: "Mine now") });

        await Assert.That(IsNull(update.GetProperty("updateSavedView"))).IsTrue();
        var stored = (await ListAsync(luca)).Single();
        await Assert.That(stored.GetProperty("name").GetString()).IsEqualTo("Long rides");
        await Assert.That(stored.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("luca");
    }

    [Test]
    public async Task AnonymousUpdateIsRejected()
    {
        var owner = await CreateUserClientAsync();
        var id = (await SaveAsync(owner, Input())).GetProperty("id").GetString();
        var anonymous = Factory.CreateClient();

        var update = await PostAsync(anonymous, UpdateMutation, new { id, input = UpdateInput() });

        await Assert.That(ErrorCodes(update)).Contains(DomainErrors.NotAuthenticatedCode);
    }

    [Test]
    public async Task ViewsStoredBeforeTheOrderExistedStayInCreationOrder()
    {
        var client = await CreateUserClientAsync();
        foreach (var name in new[] { "First", "Second", "Third" })
        {
            await SaveAsync(client, Input(name: name));
        }

        await ResetPositionsAsync();

        await Assert.That(Names(await ListAsync(client))).IsEqualTo("First,Second,Third");
    }

    [Test]
    public async Task ReorderStoresTheOrderOfTheList()
    {
        var client = await CreateUserClientAsync();
        var first = await SaveViewAsync(client, "First");
        var second = await SaveViewAsync(client, "Second");
        var third = await SaveViewAsync(client, "Third");

        var reordered = await ReorderAsync(client, [third, first, second]);

        await Assert.That(Names(reordered)).IsEqualTo("Third,First,Second");
        await Assert.That(Names(await ListAsync(client))).IsEqualTo("Third,First,Second");
    }

    [Test]
    public async Task ANewViewFollowsAReorderedList()
    {
        var client = await CreateUserClientAsync();
        var first = await SaveViewAsync(client, "First");
        var second = await SaveViewAsync(client, "Second");
        await ReorderAsync(client, [second, first]);

        await SaveViewAsync(client, "Third");

        await Assert.That(Names(await ListAsync(client))).IsEqualTo("Second,First,Third");
    }

    [Test]
    public async Task SavingAnExistingViewAgainKeepsItsPlace()
    {
        var client = await CreateUserClientAsync();
        await SaveViewAsync(client, "First");
        await SaveViewAsync(client, "Second");

        await SaveAsync(client, Input(name: "First", data: new { query = "new" }));

        await Assert.That(Names(await ListAsync(client))).IsEqualTo("First,Second");
    }

    [Test]
    public async Task ReorderPutsUnlistedViewsLastAndIgnoresRepeatedAndUnknownIds()
    {
        var client = await CreateUserClientAsync();
        await SaveViewAsync(client, "First");
        var second = await SaveViewAsync(client, "Second");
        await SaveViewAsync(client, "Third");
        var fourth = await SaveViewAsync(client, "Fourth");
        var deleted = await SaveViewAsync(client, "Deleted");
        await DataAsync(client, DeleteMutation, new { id = deleted });

        var reordered = await ReorderAsync(client, [fourth, deleted, second, fourth]);

        await Assert.That(Names(reordered)).IsEqualTo("Fourth,Second,First,Third");
    }

    [Test]
    public async Task ReorderChangesNoViewOfAnotherUserOrScope()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var first = await SaveViewAsync(luca, "First");
        var second = await SaveViewAsync(luca, "Second");
        var weekly = (await SaveAsync(luca, Input(name: "Weekly", scope: "DASHBOARD"))).GetProperty("id").GetString();
        await SaveAsync(luca, Input(name: "Monthly", scope: "DASHBOARD"));

        var miasResult = await ReorderAsync(mia, [second, first]);
        await ReorderAsync(luca, [weekly, second]);

        await Assert.That(miasResult.Count).IsEqualTo(0);
        await Assert.That(Names(await ListAsync(luca))).IsEqualTo("Second,First");
        await Assert.That(Names(await ListAsync(luca, "DASHBOARD"))).IsEqualTo("Weekly,Monthly");
    }

    [Test]
    public async Task AnonymousReorderIsRejected()
    {
        var anonymous = Factory.CreateClient();

        var reorder = await PostAsync(anonymous, ReorderMutation, new { scope = "EVENTS", ids = Array.Empty<string>() });

        await Assert.That(ErrorCodes(reorder)).Contains(DomainErrors.NotAuthenticatedCode);
    }

    private static async Task<string?> SaveViewAsync(HttpClient client, string name) =>
        (await SaveAsync(client, Input(name: name))).GetProperty("id").GetString();

    private async Task ResetPositionsAsync()
    {
        await using var scope = Factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        foreach (var view in await db.SavedViews.IgnoreQueryFilters().ToListAsync())
        {
            view.Position = 0;
        }

        await db.SaveChangesAsync();
    }
}
