using Athlify.Seed.Core;
using Athlify.Seed.Tui;

namespace Athlify.Seed.Tests;

[Category("#Unit")]
[Category("Seed")]
public sealed class ConnectionChoicesTests
{
    [Test]
    public async Task TheEnvironmentConnectionComesFirstAndIsChosenWhenNoNameIsGiven()
    {
        var configuration = Configuration("Host=env");

        var choices = new ConnectionChoices(configuration, requestedName: null);

        await Assert.That(choices.All.Select(choice => choice.Label)).IsEquivalentTo(
            [ConnectionChoice.EnvironmentLabel, "local", "staging"]);
        await Assert.That(choices.InitialIndex).IsEqualTo(0);
        await Assert.That(choices.CanPick).IsTrue();
    }

    [Test]
    public async Task ARequestedNameIsChosenIgnoringCase()
    {
        var choices = new ConnectionChoices(Configuration("Host=env"), requestedName: "STAGING");

        await Assert.That(choices.InitialIndex).IsEqualTo(2);
    }

    [Test]
    public async Task WithoutAnEnvironmentConnectionTheDefaultNameIsChosen()
    {
        var choices = new ConnectionChoices(Configuration(null, defaultName: "staging"), requestedName: null);

        await Assert.That(choices.All.Select(choice => choice.Label)).IsEquivalentTo(["local", "staging"]);
        await Assert.That(choices.InitialIndex).IsEqualTo(1);
    }

    [Test]
    public async Task OnlyTheEnvironmentConnectionLeavesNothingToPick()
    {
        var choices = new ConnectionChoices(new TestRuntimeConfiguration("Host=env", "Development"), requestedName: null);

        await Assert.That(choices.CanPick).IsFalse();
    }

    [Test]
    public async Task AnUnknownRequestedNameIsRefused()
    {
        await Assert.That(() => new ConnectionChoices(Configuration("Host=env"), requestedName: "missing"))
            .Throws<SeedException>();
    }

    private static TestRuntimeConfiguration Configuration(string? environmentConnection, string? defaultName = null)
    {
        var configuration = new TestRuntimeConfiguration(environmentConnection, "Development", defaultName);
        configuration.Connections["local"] = "Host=localhost";
        configuration.Connections["staging"] = "Host=staging";
        return configuration;
    }
}
