using Athlify.Seed.Core;
using Athlify.Seed.Database;

namespace Athlify.Seed.Tests;

[Category("#Internal")]
[Category("Seed")]
public sealed class TargetDatabaseTests
{
    /// <summary>A local port where nothing listens, so the connection is refused at once.</summary>
    private const string UnreachableConnection = "Host=127.0.0.1;Port=1;Database=athlify;Username=postgres;Password=secret;Timeout=2";

    [Test]
    public async Task AnUnreachableDatabaseIsReportedWithoutTheConnectionString()
    {
        var exception = await Assert.ThrowsAsync<SeedException>(
            () => new TargetDatabase().OpenAsync(UnreachableConnection, "target", CancellationToken.None));

        await Assert.That(exception!.Message).Contains("not reachable");
        await Assert.That(exception.Message).DoesNotContain("secret");
    }
}
