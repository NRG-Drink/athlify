using Athlify.Seed.Core;

namespace Athlify.Api.Tests.Seeding;

public class SeedRuntimeConfigurationTests
{
    [Test]
    public async Task ReadsTheNamedConnectionsOfTheSettingsFile()
    {
        using var directory = new SettingsDirectory(
            """{ "Seed": { "DefaultConnection": "local", "Connections": { "local": "Host=localhost", "compose": "Host=db.localhost" } } }""");
        var configuration = new SeedRuntimeConfiguration(directory.Path);

        await Assert.That(configuration.ConnectionNames).IsEquivalentTo(new[] { "local", "compose" });
        await Assert.That(configuration.DefaultConnectionName).IsEqualTo("local");
        await Assert.That(configuration.GetNamedConnection("compose")).IsEqualTo("Host=db.localhost");
    }

    [Test]
    public async Task WithoutASettingsFileThereAreNoNamedConnections()
    {
        using var directory = new SettingsDirectory(content: null);
        var configuration = new SeedRuntimeConfiguration(directory.Path);

        await Assert.That(configuration.ConnectionNames.Count).IsEqualTo(0);
        await Assert.That(configuration.DefaultConnectionName).IsNull();
    }

    [Test]
    public async Task AnUnknownNameListsTheKnownConnectionsWithoutTheirValues()
    {
        using var directory = new SettingsDirectory("""{ "Seed": { "Connections": { "local": "Password=sentinel" } } }""");

        var exception = Assert.Throws<SeedException>(() => new SeedRuntimeConfiguration(directory.Path).GetNamedConnection("remote"));

        await Assert.That(exception.Message).Contains("local");
        await Assert.That(exception.Message).DoesNotContain("sentinel");
    }

    [Test]
    public async Task ABrokenSettingsFileIsReportedWithoutItsContent()
    {
        using var directory = new SettingsDirectory("""{ "Seed": { "Connections": { "local": "Password=sentinel" """);

        var exception = Assert.Throws<SeedException>(() => _ = new SeedRuntimeConfiguration(directory.Path).ConnectionNames);

        await Assert.That(exception.Message).Contains(SeedRuntimeConfiguration.SettingsFile);
        await Assert.That(exception.Message).DoesNotContain("sentinel");
    }

    [Test]
    public async Task TheExampleFileCanBeRead()
    {
        var example = await File.ReadAllTextAsync(FindExampleFile());
        using var directory = new SettingsDirectory(example);
        var configuration = new SeedRuntimeConfiguration(directory.Path);

        await Assert.That(configuration.ConnectionNames).Contains(configuration.DefaultConnectionName!);
    }

    private static string FindExampleFile()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null)
        {
            var candidate = System.IO.Path.Combine(directory.FullName, "Athlify.Seed", "seedsettings.example.json");
            if (File.Exists(candidate))
            {
                return candidate;
            }

            directory = directory.Parent;
        }

        throw new FileNotFoundException("seedsettings.example.json was not found above the test output.");
    }

    private sealed class SettingsDirectory : IDisposable
    {
        public SettingsDirectory(string? content)
        {
            Path = Directory.CreateTempSubdirectory("athlify-seed-").FullName;
            if (content is not null)
            {
                File.WriteAllText(System.IO.Path.Combine(Path, SeedRuntimeConfiguration.SettingsFile), content);
            }
        }

        public string Path { get; }

        public void Dispose() => Directory.Delete(Path, recursive: true);
    }
}
