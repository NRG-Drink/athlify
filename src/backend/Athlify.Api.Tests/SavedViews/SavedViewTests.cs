using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.SavedViews;
using Athlify.Model.Database;
using Athlify.Model.SavedViews;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using static Athlify.Api.Tests.SavedViews.SavedViewGraphQl;

namespace Athlify.Api.Tests.SavedViews;

[Category("#Unit")]
[Category("Domain")]
public class SavedViewTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly SavedViewGraphQl _savedViewGraphQl = new();

    [Test]
    public async Task SaveCreatesAViewAndReturnsThePayloadUnchanged()
    {
        var client = await CreateUserClientAsync();

        var saved = await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(data: new { search = "from=2026-01-01", nested = new { flag = true } }));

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
        await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "First"));
        await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "Second"));
        await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "Weekly", scope: "DASHBOARD"));

        var activities = (await _savedViewGraphQl.ListAsync(client)).Select(v => v.GetProperty("name").GetString()).ToList();
        var dashboard = (await _savedViewGraphQl.ListAsync(client, "DASHBOARD")).Select(v => v.GetProperty("name").GetString()).ToList();

        await Assert.That(string.Join(",", activities)).IsEqualTo("First,Second");
        await Assert.That(string.Join(",", dashboard)).IsEqualTo("Weekly");
    }

    [Test]
    public async Task SaveWithAnExistingNameReplacesThatView()
    {
        var client = await CreateUserClientAsync();
        var first = await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(data: new { query = "old" }));

        var second = await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "  Long rides ", version: 2, data: new { query = "new" }));

        await Assert.That(second.GetProperty("id").GetString()).IsEqualTo(first.GetProperty("id").GetString());
        await Assert.That(second.GetProperty("version").GetInt32()).IsEqualTo(2);
        await Assert.That(second.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("new");
        await Assert.That((await _savedViewGraphQl.ListAsync(client)).Count).IsEqualTo(1);
    }

    [Test]
    public async Task ColorIsSetAndResetWithoutChangingThePayload()
    {
        var client = await CreateUserClientAsync();
        var saved = await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(data: new { query = "kept" }));
        var id = saved.GetProperty("id").GetString();

        var colored = await _savedViewGraphQl.SetColorAsync(client, id, "TEAL");
        var listed = (await _savedViewGraphQl.ListAsync(client))[0];
        var reset = await _savedViewGraphQl.SetColorAsync(client, id, null);

        await Assert.That(_graphQl.IsNull(saved.GetProperty("color"))).IsTrue();
        await Assert.That(colored.GetProperty("color").GetString()).IsEqualTo("TEAL");
        await Assert.That(listed.GetProperty("color").GetString()).IsEqualTo("TEAL");
        await Assert.That(listed.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("kept");
        await Assert.That(_graphQl.IsNull(reset.GetProperty("color"))).IsTrue();
    }

    [Test]
    public async Task OnlyANewViewTakesTheColorOfTheInput()
    {
        var client = await CreateUserClientAsync();
        var created = await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(color: "RED"));
        var id = created.GetProperty("id").GetString();

        var replaced = await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(color: "BLUE"));
        var updated = (await _graphQl.DataAsync(client, UpdateMutation, new { id, input = _savedViewGraphQl.UpdateInput() }))
            .GetProperty("updateSavedView");

        await Assert.That(created.GetProperty("color").GetString()).IsEqualTo("RED");
        await Assert.That(replaced.GetProperty("color").GetString()).IsEqualTo("RED");
        await Assert.That(updated.GetProperty("color").GetString()).IsEqualTo("RED");
    }

    [Test]
    public async Task AnotherUserCannotSetTheColorOfAView()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var id = (await _savedViewGraphQl.SaveAsync(luca, _savedViewGraphQl.Input())).GetProperty("id").GetString();

        var miasChange = await _savedViewGraphQl.SetColorAsync(mia, id, "PINK");

        await Assert.That(_graphQl.IsNull(miasChange)).IsTrue();
        await Assert.That(_graphQl.IsNull((await _savedViewGraphQl.ListAsync(luca))[0].GetProperty("color"))).IsTrue();
    }

    [Test]
    public async Task DeleteRemovesTheView()
    {
        var client = await CreateUserClientAsync();
        var id = (await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input())).GetProperty("id").GetString();

        var deleted = (await _graphQl.DataAsync(client, DeleteMutation, new { id })).GetProperty("deleteSavedView");

        await Assert.That(deleted.GetString()).IsEqualTo(id);
        await Assert.That((await _savedViewGraphQl.ListAsync(client)).Count).IsEqualTo(0);
    }

    [Test]
    public async Task AnotherUserCanNeitherSeeNorChangeNorDeleteAView()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var id = (await _savedViewGraphQl.SaveAsync(luca, _savedViewGraphQl.Input(data: new { query = "luca" }))).GetProperty("id").GetString();

        var miasViews = await _savedViewGraphQl.ListAsync(mia);
        var miasSave = await _savedViewGraphQl.SaveAsync(mia, _savedViewGraphQl.Input(data: new { query = "mia" }));
        var miasDelete = (await _graphQl.DataAsync(mia, DeleteMutation, new { id })).GetProperty("deleteSavedView");

        await Assert.That(miasViews.Count).IsEqualTo(0);
        await Assert.That(miasSave.GetProperty("id").GetString()).IsNotEqualTo(id);
        await Assert.That(_graphQl.IsNull(miasDelete)).IsTrue();
        var lucasViews = await _savedViewGraphQl.ListAsync(luca);
        await Assert.That(lucasViews.Count).IsEqualTo(1);
        await Assert.That(lucasViews[0].GetProperty("data").GetProperty("query").GetString()).IsEqualTo("luca");
    }

    [Test]
    public async Task AnonymousCallsAreRejected()
    {
        var anonymous = Factory.CreateClient();

        var list = await _graphQl.PostAsync(anonymous, ListQuery, new { scope = "EVENTS" });
        var save = await _graphQl.PostAsync(anonymous, SaveMutation, new { input = _savedViewGraphQl.Input() });

        await Assert.That(_graphQl.ErrorCodes(list)).Contains(DomainGraphQLException.NotAuthenticatedCode);
        await Assert.That(_graphQl.ErrorCodes(save)).Contains(DomainGraphQLException.NotAuthenticatedCode);
    }

    [Test]
    [Arguments("")]
    [Arguments("   ")]
    public async Task SaveRejectsAMissingName(string name)
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, SaveMutation, new { input = _savedViewGraphQl.Input(name: name) });

        await _graphQl.AssertValidationRuleAsync(root, "name", null);
        await Assert.That((await _savedViewGraphQl.ListAsync(client)).Count).IsEqualTo(0);
    }

    [Test]
    public async Task SaveRejectsATooLongName()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, SaveMutation,
            new { input = _savedViewGraphQl.Input(name: new string('x', SavedView.MaxNameLength + 1)) });

        await _graphQl.AssertValidationRuleAsync(root, "name", ValidationErrors.TooLongRule, SavedView.MaxNameLength);
    }

    [Test]
    public async Task SaveRejectsAVersionBelowOne()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, SaveMutation, new { input = _savedViewGraphQl.Input(version: 0) });

        await _graphQl.AssertValidationRuleAsync(root, "version", SavedViewValidation.VersionNotPositiveRule);
    }

    [Test]
    public async Task SaveRejectsDataThatIsNotAnObject()
    {
        var client = await CreateUserClientAsync();

        var array = await _graphQl.PostAsync(client, SaveMutation, new { input = _savedViewGraphQl.Input(data: new[] { 1, 2 }) });
        var text = await _graphQl.PostAsync(client, SaveMutation, new { input = _savedViewGraphQl.Input(data: "view") });

        await _graphQl.AssertValidationRuleAsync(array, "data", SavedViewValidation.NotObjectRule);
        await _graphQl.AssertValidationRuleAsync(text, "data", SavedViewValidation.NotObjectRule);
        await Assert.That((await _savedViewGraphQl.ListAsync(client)).Count).IsEqualTo(0);
    }

    [Test]
    public async Task SaveRejectsOversizedData()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, SaveMutation,
            new { input = _savedViewGraphQl.Input(data: new { query = new string('x', SavedViewValidation.MaxDataBytes) }) });

        await _graphQl.AssertValidationRuleAsync(root, "data", SavedViewValidation.TooLargeRule);
        await Assert.That((await _savedViewGraphQl.ListAsync(client)).Count).IsEqualTo(0);
    }

    [Test]
    public async Task SaveRejectsANewViewWhenTheScopeIsFull()
    {
        var client = await CreateUserClientAsync();
        for (var i = 0; i < SavedViewValidation.MaxViewsPerScope; i++)
        {
            await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: $"View {i}"));
        }

        var full = await _graphQl.PostAsync(client, SaveMutation, new { input = _savedViewGraphQl.Input(name: "One too many") });
        var replaced = await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "View 0", data: new { query = "still allowed" }));
        var otherScope = await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "One too many", scope: "EVENTS"));

        await _graphQl.AssertValidationRuleAsync(full, "name", SavedViewValidation.LimitReachedRule);
        await Assert.That(replaced.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("still allowed");
        await Assert.That(otherScope.GetProperty("scope").GetString()).IsEqualTo("EVENTS");
    }

    [Test]
    public async Task UpdateReplacesThePayloadButKeepsIdAndName()
    {
        var client = await CreateUserClientAsync();
        var saved = await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(data: new { query = "old" }));
        var id = saved.GetProperty("id").GetString();

        var root = await _graphQl.DataAsync(client, UpdateMutation, new { id, input = _savedViewGraphQl.UpdateInput(2, new { query = "new" }) });

        var updated = root.GetProperty("updateSavedView");
        await Assert.That(updated.GetProperty("id").GetString()).IsEqualTo(id);
        await Assert.That(updated.GetProperty("name").GetString()).IsEqualTo("Long rides");
        await Assert.That(updated.GetProperty("version").GetInt32()).IsEqualTo(2);
        await Assert.That(updated.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("new");
        await Assert.That((await _savedViewGraphQl.ListAsync(client)).Count).IsEqualTo(1);
    }

    [Test]
    public async Task UpdateRejectsAnInvalidPayloadAndKeepsTheStoredOne()
    {
        var client = await CreateUserClientAsync();
        var id = (await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(data: new { query = "old" }))).GetProperty("id").GetString();

        var version = await _graphQl.PostAsync(client, UpdateMutation, new { id, input = _savedViewGraphQl.UpdateInput(version: 0) });
        var notObject = await _graphQl.PostAsync(client, UpdateMutation, new { id, input = _savedViewGraphQl.UpdateInput(data: new[] { 1 }) });
        var tooLarge = await _graphQl.PostAsync(client, UpdateMutation,
            new { id, input = _savedViewGraphQl.UpdateInput(data: new { query = new string('x', SavedViewValidation.MaxDataBytes) }) });

        await _graphQl.AssertValidationRuleAsync(version, "version", SavedViewValidation.VersionNotPositiveRule);
        await _graphQl.AssertValidationRuleAsync(notObject, "data", SavedViewValidation.NotObjectRule);
        await _graphQl.AssertValidationRuleAsync(tooLarge, "data", SavedViewValidation.TooLargeRule);
        var stored = (await _savedViewGraphQl.ListAsync(client)).Single();
        await Assert.That(stored.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("old");
    }

    [Test]
    public async Task UpdateWithANameRenamesAndReplacesThePayloadTogether()
    {
        var client = await CreateUserClientAsync();
        var id = (await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(data: new { query = "old" }))).GetProperty("id").GetString();

        var root = await _graphQl.DataAsync(client, UpdateMutation,
            new { id, input = _savedViewGraphQl.UpdateInput(data: new { query = "new" }, name: "  Short rides ") });

        var updated = root.GetProperty("updateSavedView");
        await Assert.That(updated.GetProperty("name").GetString()).IsEqualTo("Short rides");
        await Assert.That(updated.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("new");
        await Assert.That((await _savedViewGraphQl.ListAsync(client)).Count).IsEqualTo(1);
    }

    [Test]
    public async Task UpdateWithItsOwnNameSucceeds()
    {
        var client = await CreateUserClientAsync();
        var id = (await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input())).GetProperty("id").GetString();

        var root = await _graphQl.DataAsync(client, UpdateMutation, new { id, input = _savedViewGraphQl.UpdateInput(name: "Long rides") });

        await Assert.That(root.GetProperty("updateSavedView").GetProperty("name").GetString()).IsEqualTo("Long rides");
    }

    [Test]
    public async Task UpdateWithANameOfAnotherViewInTheScopeIsRejectedAndChangesNothing()
    {
        var client = await CreateUserClientAsync();
        await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "Taken"));
        var id = (await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "Other", data: new { query = "old" }))).GetProperty("id").GetString();

        var root = await _graphQl.PostAsync(client, UpdateMutation,
            new { id, input = _savedViewGraphQl.UpdateInput(data: new { query = "new" }, name: "Taken") });

        await _graphQl.AssertValidationRuleAsync(root, "name", SavedViewValidation.NameTakenRule);
        var other = (await _savedViewGraphQl.ListAsync(client)).Single(v => v.GetProperty("name").GetString() == "Other");
        await Assert.That(other.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("old");
    }

    [Test]
    public async Task UpdateWithANameUsedInAnotherScopeIsAllowed()
    {
        var client = await CreateUserClientAsync();
        await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "Weekly", scope: "DASHBOARD"));
        var id = (await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "Other"))).GetProperty("id").GetString();

        var root = await _graphQl.DataAsync(client, UpdateMutation, new { id, input = _savedViewGraphQl.UpdateInput(name: "Weekly") });

        await Assert.That(root.GetProperty("updateSavedView").GetProperty("name").GetString()).IsEqualTo("Weekly");
    }

    [Test]
    [Arguments("")]
    [Arguments("   ")]
    public async Task UpdateRejectsAMissingName(string name)
    {
        var client = await CreateUserClientAsync();
        var id = (await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input())).GetProperty("id").GetString();

        var root = await _graphQl.PostAsync(client, UpdateMutation, new { id, input = _savedViewGraphQl.UpdateInput(name: name) });

        await _graphQl.AssertValidationRuleAsync(root, "name", null);
    }

    [Test]
    public async Task UpdateRejectsATooLongName()
    {
        var client = await CreateUserClientAsync();
        var id = (await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input())).GetProperty("id").GetString();

        var root = await _graphQl.PostAsync(client, UpdateMutation,
            new { id, input = _savedViewGraphQl.UpdateInput(name: new string('x', SavedView.MaxNameLength + 1)) });

        await _graphQl.AssertValidationRuleAsync(root, "name", ValidationErrors.TooLongRule, SavedView.MaxNameLength);
    }

    [Test]
    public async Task AnotherUserCannotUpdateOrRenameAView()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var id = (await _savedViewGraphQl.SaveAsync(luca, _savedViewGraphQl.Input(data: new { query = "luca" }))).GetProperty("id").GetString();

        var update = await _graphQl.DataAsync(mia, UpdateMutation, new { id, input = _savedViewGraphQl.UpdateInput(name: "Mine now") });

        await Assert.That(_graphQl.IsNull(update.GetProperty("updateSavedView"))).IsTrue();
        var stored = (await _savedViewGraphQl.ListAsync(luca)).Single();
        await Assert.That(stored.GetProperty("name").GetString()).IsEqualTo("Long rides");
        await Assert.That(stored.GetProperty("data").GetProperty("query").GetString()).IsEqualTo("luca");
    }

    [Test]
    public async Task AnonymousUpdateIsRejected()
    {
        var owner = await CreateUserClientAsync();
        var id = (await _savedViewGraphQl.SaveAsync(owner, _savedViewGraphQl.Input())).GetProperty("id").GetString();
        var anonymous = Factory.CreateClient();

        var update = await _graphQl.PostAsync(anonymous, UpdateMutation, new { id, input = _savedViewGraphQl.UpdateInput() });

        await Assert.That(_graphQl.ErrorCodes(update)).Contains(DomainGraphQLException.NotAuthenticatedCode);
    }

    [Test]
    public async Task ViewsStoredBeforeTheOrderExistedStayInCreationOrder()
    {
        var client = await CreateUserClientAsync();
        foreach (var name in new[] { "First", "Second", "Third" })
        {
            await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: name));
        }

        await ResetPositionsAsync();

        await Assert.That(_savedViewGraphQl.Names(await _savedViewGraphQl.ListAsync(client))).IsEqualTo("First,Second,Third");
    }

    [Test]
    public async Task ReorderStoresTheOrderOfTheList()
    {
        var client = await CreateUserClientAsync();
        var first = await SaveViewAsync(client, "First");
        var second = await SaveViewAsync(client, "Second");
        var third = await SaveViewAsync(client, "Third");

        var reordered = await _savedViewGraphQl.ReorderAsync(client, [third, first, second]);

        await Assert.That(_savedViewGraphQl.Names(reordered)).IsEqualTo("Third,First,Second");
        await Assert.That(_savedViewGraphQl.Names(await _savedViewGraphQl.ListAsync(client))).IsEqualTo("Third,First,Second");
    }

    [Test]
    public async Task ANewViewFollowsAReorderedList()
    {
        var client = await CreateUserClientAsync();
        var first = await SaveViewAsync(client, "First");
        var second = await SaveViewAsync(client, "Second");
        await _savedViewGraphQl.ReorderAsync(client, [second, first]);

        await SaveViewAsync(client, "Third");

        await Assert.That(_savedViewGraphQl.Names(await _savedViewGraphQl.ListAsync(client))).IsEqualTo("Second,First,Third");
    }

    [Test]
    public async Task SavingAnExistingViewAgainKeepsItsPlace()
    {
        var client = await CreateUserClientAsync();
        await SaveViewAsync(client, "First");
        await SaveViewAsync(client, "Second");

        await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: "First", data: new { query = "new" }));

        await Assert.That(_savedViewGraphQl.Names(await _savedViewGraphQl.ListAsync(client))).IsEqualTo("First,Second");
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
        await _graphQl.DataAsync(client, DeleteMutation, new { id = deleted });

        var reordered = await _savedViewGraphQl.ReorderAsync(client, [fourth, deleted, second, fourth]);

        await Assert.That(_savedViewGraphQl.Names(reordered)).IsEqualTo("Fourth,Second,First,Third");
    }

    [Test]
    public async Task ReorderChangesNoViewOfAnotherUserOrScope()
    {
        var luca = await CreateUserClientAsync("luca@example.com");
        var mia = await CreateUserClientAsync("mia@example.com");
        var first = await SaveViewAsync(luca, "First");
        var second = await SaveViewAsync(luca, "Second");
        var weekly = (await _savedViewGraphQl.SaveAsync(luca, _savedViewGraphQl.Input(name: "Weekly", scope: "DASHBOARD"))).GetProperty("id").GetString();
        await _savedViewGraphQl.SaveAsync(luca, _savedViewGraphQl.Input(name: "Monthly", scope: "DASHBOARD"));

        var miasResult = await _savedViewGraphQl.ReorderAsync(mia, [second, first]);
        await _savedViewGraphQl.ReorderAsync(luca, [weekly, second]);

        await Assert.That(miasResult.Count).IsEqualTo(0);
        await Assert.That(_savedViewGraphQl.Names(await _savedViewGraphQl.ListAsync(luca))).IsEqualTo("Second,First");
        await Assert.That(_savedViewGraphQl.Names(await _savedViewGraphQl.ListAsync(luca, "DASHBOARD"))).IsEqualTo("Weekly,Monthly");
    }

    [Test]
    public async Task AnonymousReorderIsRejected()
    {
        var anonymous = Factory.CreateClient();

        var reorder = await _graphQl.PostAsync(anonymous, ReorderMutation, new { scope = "EVENTS", ids = Array.Empty<string>() });

        await Assert.That(_graphQl.ErrorCodes(reorder)).Contains(DomainGraphQLException.NotAuthenticatedCode);
    }

    private async Task<string?> SaveViewAsync(HttpClient client, string name)
        => (await _savedViewGraphQl.SaveAsync(client, _savedViewGraphQl.Input(name: name))).GetProperty("id").GetString();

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
