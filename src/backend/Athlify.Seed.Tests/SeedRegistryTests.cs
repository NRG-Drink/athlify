using Athlify.Seed.Core;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Seed.Tests;

[Category("#Unit")]
[Category("Seed")]
public class SeedRegistryTests
{
    private static SeedRegistry CreateRegistry()
    {
        using var host = Program.CreateHost(TextWriter.Null, TextReader.Null);
        return host.Services.GetRequiredService<SeedRegistry>();
    }

    private static string[] Names(IEnumerable<ISeeder> seeders) => [.. seeders.Select(seeder => seeder.Name)];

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
    public async Task TheHelpProfileSharesNoAreaWithTheDefaultSet()
    {
        var all = Names(CreateRegistry().Resolve(["all"], includePrerequisites: true));
        var help = Names(CreateRegistry().Resolve(["help"], includePrerequisites: true));

        await Assert.That(help).IsNotEmpty();
        await Assert.That(help.All(name => name.StartsWith("help-", StringComparison.Ordinal))).IsTrue();
        await Assert.That(help.Intersect(all).Count()).IsEqualTo(0);
    }

    [Test]
    public async Task AllLeavesOutTheProfiles()
    {
        var names = Names(CreateRegistry().Resolve(["all"], includePrerequisites: true));

        await Assert.That(names).Contains("activities");
        await Assert.That(names).DoesNotContain("tss-scenario");
        await Assert.That(names).DoesNotContain("tss-story");
    }
}
