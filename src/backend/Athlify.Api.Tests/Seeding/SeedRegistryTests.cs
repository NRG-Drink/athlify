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

        await Assert.That(names).IsEquivalentTo(new[] { "tags", "bikes", "gadgets", "maintenance-cycles" });
        await Assert.That(Array.IndexOf(names, "bikes")).IsLessThan(Array.IndexOf(names, "gadgets"));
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

    [Test]
    public async Task EveryKnownNameHasADescription()
    {
        var registry = CreateRegistry();

        foreach (var name in registry.KnownNames)
        {
            await Assert.That(registry.Describe(name, SeedVolumes.For(SeedSize.Default))).IsNotEmpty();
        }
    }

    [Test]
    public async Task TheDescriptionOfAnAreaShowsItsRowsForTheSizeAndEveryPrerequisite()
    {
        var registry = CreateRegistry();

        var small = registry.Describe("assignments", SeedVolumes.For(SeedSize.Small));
        var large = registry.Describe("assignments", SeedVolumes.For(SeedSize.Large));

        await Assert.That(small).Contains("10 of the newest activities");
        await Assert.That(large).Contains("150 of the newest activities");
        await Assert.That(small).Contains("Needs: tags, ");
        await Assert.That(small).Contains("bikes");
    }

    [Test]
    public async Task TheDescriptionOfAProfileListsItsAreas()
    {
        var description = CreateRegistry().Describe("tss", SeedVolumes.For(SeedSize.Default));

        await Assert.That(description).Contains("tss-scenario");
        await Assert.That(description).Contains("tss-story");
    }

    private sealed class FakeSeeder(string name, params string[] dependsOn) : ISeeder
    {
        public string Name => name;
        public IReadOnlyCollection<string> DependsOn => dependsOn;
        public string? Profile => null;

        public string Describe(SeedVolumes volumes) => name;

        public Task<int> SeedAsync(SeedContext context, CancellationToken cancellationToken) => Task.FromResult(0);

        public Task<int> ClearAsync(SeedContext context, CancellationToken cancellationToken) => Task.FromResult(0);

        public Task<int> CountAsync(SeedContext context, CancellationToken cancellationToken) => Task.FromResult(0);
    }
}
