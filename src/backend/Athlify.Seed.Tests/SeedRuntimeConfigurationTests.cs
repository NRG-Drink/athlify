using Athlify.Seed.Core;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Seed.Tests;

[Category("#Internal")]
[Category("Seed")]
public class SeedRuntimeConfigurationTests
{
    [Test]
    public async Task ReadsTheNamedConnectionsOfTheSettingsFile()
    {
        using var directory = new SettingsDirectory(
            """{ "Seed": { "DefaultConnection": "local", "Connections": { "local": "Host=localhost", "compose": "Host=db.localhost" } } }""");
        var configuration = Load(directory);

        await Assert.That(configuration.ConnectionNames).IsEquivalentTo(["local", "compose"]);
        await Assert.That(configuration.DefaultConnectionName).IsEqualTo("local");
        await Assert.That(configuration.GetNamedConnection("compose")).IsEqualTo("Host=db.localhost");
    }

    [Test]
    public async Task ABrokenSettingsFileIsReportedWithoutItsContent()
    {
        using var directory = new SettingsDirectory("""{ "Seed": { "Connections": { "local": "Password=sentinel" """);

        var exception = Assert.Throws<SeedException>(() => _ = Load(directory));

        await Assert.That(exception.Message).Contains(Program.SettingsFile);
        await Assert.That(exception.Message).DoesNotContain("sentinel");
    }

    private static ISeedRuntimeConfiguration Load(SettingsDirectory directory)
    {
        using var host = Program.CreateHost(TextWriter.Null, TextReader.Null, directory.Path);
        return host.Services.GetRequiredService<ISeedRuntimeConfiguration>();
    }

    private sealed class SettingsDirectory : IDisposable
    {
        public SettingsDirectory(string? content)
        {
            Path = Directory.CreateTempSubdirectory("athlify-seed-").FullName;
            if (content is not null)
            {
                File.WriteAllText(System.IO.Path.Combine(Path, Program.SettingsFile), content);
            }
        }

        public string Path { get; }

        public void Dispose() => Directory.Delete(Path, recursive: true);
    }
}
