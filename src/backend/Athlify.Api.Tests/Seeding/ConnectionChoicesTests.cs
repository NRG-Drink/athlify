using Athlify.Seed.Core;
using Athlify.Seed.Tui;

namespace Athlify.Api.Tests.Seeding;

public class ConnectionChoicesTests
{
    private static TestRuntimeConfiguration Configuration(string? environmentConnection) =>
        new(environmentConnection, "Development", defaultConnectionName: "compose")
        {
            Connections = { ["aspire"] = "Host=a", ["compose"] = "Host=c" },
        };

    private static string? Initial(ConnectionChoices choices) => choices.All[choices.InitialIndex].Name;

    [Test]
    public async Task StartsWithTheDefaultConnection()
    {
        var choices = new ConnectionChoices(Configuration(null), requestedName: null);

        await Assert.That(choices.CanPick).IsTrue();
        await Assert.That(Initial(choices)).IsEqualTo("compose");
    }

    [Test]
    public async Task StartsWithTheEnvironmentVariableWhenItIsSet()
    {
        var choices = new ConnectionChoices(Configuration("Host=environment"), requestedName: null);

        await Assert.That(choices.All[choices.InitialIndex].Label).IsEqualTo(ConnectionChoice.EnvironmentLabel);
        await Assert.That(choices.All.Count).IsEqualTo(3);
    }

    [Test]
    public async Task StartsWithTheRequestedConnection()
    {
        var choices = new ConnectionChoices(Configuration("Host=environment"), "aspire");

        await Assert.That(Initial(choices)).IsEqualTo("aspire");
    }

    [Test]
    public async Task RejectsAnUnknownRequestedConnection()
    {
        await Assert.That(() => new ConnectionChoices(Configuration(null), "missing")).Throws<SeedException>();
    }

    [Test]
    public async Task RejectsAnUnknownDefaultConnectionLikeTheCommandLine()
    {
        var configuration = new TestRuntimeConfiguration(null, "Development", defaultConnectionName: "misspelled")
        {
            Connections = { ["aspire"] = "Host=a" },
        };

        await Assert.That(() => new ConnectionChoices(configuration, requestedName: null)).Throws<SeedException>();
    }

    [Test]
    public async Task ThereIsNothingToPickWithOnlyTheEnvironmentVariable()
    {
        var choices = new ConnectionChoices(new TestRuntimeConfiguration("Host=environment", "Development"), requestedName: null);

        await Assert.That(choices.CanPick).IsFalse();
    }
}
