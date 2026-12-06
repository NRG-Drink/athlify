using Athlify.Seed;
using Athlify.Seed.Core;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.Seeding;

public class SeedRegistryTests
{
    private static SeedRegistry CreateRegistry()
    {
        using var services = SeedApplication.CreateServices(TextWriter.Null, TextReader.Null);
        return services.GetRequiredService<SeedRegistry>();
    }

    private static string[] Names(IEnumerable<ISeeder> seeders) => seeders.Select(seeder => seeder.Name).ToArray();

    [Test]
    public async Task EveryAreaComesAfterItsPrerequisites()
    {
        var names = Names(CreateRegistry().All);

        foreach (var seeder in CreateRegistry().All)
        {
            foreach (var dependency in seeder.DependsOn)
            {
                await Assert.That(Array.IndexOf(names, dependency)).IsLessThan(Array.IndexOf(names, seeder.Name));
            }
        }
    }

    [Test]
    public async Task AllLeavesOutTheTssProfile()
    {
        var names = Names(CreateRegistry().Resolve(["all"], includePrerequisites: true));

        await Assert.That(names).Contains("activities");
        await Assert.That(names).DoesNotContain("tss-scenario");
        await Assert.That(names).DoesNotContain("tss-story");
    }

    [Test]
    public async Task TheTssProfileSelectsBothTssAreas()
    {
        var names = Names(CreateRegistry().Resolve(["tss"], includePrerequisites: true));

        await Assert.That(names.Order()).IsEquivalentTo(new[] { "tss-scenario", "tss-story" });
    }

    [Test]
    public async Task OneAreaPullsItsPrerequisitesInOrder()
    {
        var names = Names(CreateRegistry().Resolve(["maintenance-cycles"], includePrerequisites: true));

        await Assert.That(names).IsEquivalentTo(new[] { "tags", "vehicles", "gadgets", "maintenance-cycles" });
        await Assert.That(Array.IndexOf(names, "vehicles")).IsLessThan(Array.IndexOf(names, "gadgets"));
    }

    [Test]
    public async Task WithoutPrerequisitesOnlyTheNamedAreaIsSelected()
    {
        var names = Names(CreateRegistry().Resolve(["gadgets"], includePrerequisites: false));

        await Assert.That(names).IsEquivalentTo(new[] { "gadgets" });
    }

    [Test]
    public async Task AnUnknownAreaIsRefusedWithTheKnownNames()
    {
        var exception = Assert.Throws<SeedException>(() => CreateRegistry().Resolve(["nope"], includePrerequisites: true));

        await Assert.That(exception.Message).Contains("Unknown area 'nope'").And.Contains("body-stats");
    }

    [Test]
    public async Task ACycleIsRejected()
    {
        var exception = Assert.Throws<InvalidOperationException>(
            () => new SeedRegistry([new FakeSeeder("a", "b"), new FakeSeeder("b", "a")]));

        await Assert.That(exception.Message).Contains("cycle");
    }

    [Test]
    public async Task AnUnknownDependencyIsRejected()
    {
        var exception = Assert.Throws<InvalidOperationException>(() => new SeedRegistry([new FakeSeeder("a", "missing")]));

        await Assert.That(exception.Message).Contains("missing");
    }

    private sealed class FakeSeeder(string name, params string[] dependsOn) : ISeeder
    {
        public string Name => name;
        public IReadOnlyCollection<string> DependsOn => dependsOn;
        public string? Profile => null;

        public Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken) => Task.FromResult(0);

        public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) => Task.FromResult(0);

        public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) => Task.FromResult(0);
    }
}
