using Athlify.Seed.Core;
using Athlify.Seed.Safety;

namespace Athlify.Seed.Tests;

[Category("Seed")]
public class TargetGuardTests
{
    private readonly TargetGuard guard = new();

    [Test]
    [Arguments("Host=localhost;Port=5094;Database=athlify;Username=postgres", "Development")]
    [Arguments("Host=127.0.0.1;Database=athlify", null)]
    [Arguments("Host=dev.localhost;Database=athlify", "Development")]
    public async Task ALocalDatabaseIsAccepted(string connection, string? environment)
    {
        await Assert.That(() => guard.EnsureWritable(DatabaseTarget.From(connection), environment, force: false)).ThrowsNothing();
    }

    [Test]
    public async Task ARemoteHostIsRefusedWithoutForce()
    {
        var exception = Assert.Throws<SeedException>(
            () => guard.EnsureWritable(DatabaseTarget.From("Host=db.example.com;Database=athlify"), "Development", force: false));

        await Assert.That(exception.Message).Contains("db.example.com").And.Contains("--force");
    }

    [Test]
    public async Task ProductionIsRefusedWithoutForce()
    {
        var exception = Assert.Throws<SeedException>(
            () => guard.EnsureWritable(DatabaseTarget.From("Host=localhost;Database=athlify"), "Production", force: false));

        await Assert.That(exception.Message).Contains("Production");
    }

    [Test]
    public async Task ForceAllowsRemoteHostsAndProduction()
    {
        await Assert.That(
            () => guard.EnsureWritable(DatabaseTarget.From("Host=db.example.com;Database=athlify"), "Production", force: true))
            .ThrowsNothing();
    }

    [Test]
    public async Task AnInvalidConnectionStringIsRefusedWithAMessage()
    {
        var exception = Assert.Throws<SeedException>(() => DatabaseTarget.From("not a connection string"));

        await Assert.That(exception.Message).Contains("not valid");
    }

    [Test]
    public async Task TheTargetNeverShowsThePassword()
    {
        var target = DatabaseTarget.From("Host=localhost;Port=5094;Database=athlify;Username=postgres;Password=secret");

        await Assert.That(target.ToString()).IsEqualTo("postgres@localhost:5094/athlify");
    }
}
