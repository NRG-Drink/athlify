using Athlify.Api.Hosting;
using Athlify.Model.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Athlify.Api.Tests.Hosting;

/// <summary>Which GraphQL requests write log lines.</summary>
[Category("#Unit")]
[Category("Platform")]
public sealed class GraphQLLogTests
{
    private const string EfCommandCategory = "Microsoft.EntityFrameworkCore.Database.Command";
    private const string BikesQuery = "query ListBikes { bikes { nodes { id brand model } } }";

    private static readonly string ErrorLoggerCategory = typeof(GraphQLErrorLogger).FullName!;

    private readonly GraphQl _graphQl = new();

    [Test]
    public async Task AnUnexpectedResolverErrorIsLoggedWithTheOperationAndPath()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            await scope.ServiceProvider.GetRequiredService<AthlifyDbContext>().Database
                .ExecuteSqlRawAsync("ALTER TABLE Bikes RENAME TO BikesUnavailable");
        }

        await _graphQl.PostAsync(client, BikesQuery);

        var entry = factory.Log.Entries.Single(e => e.Category == ErrorLoggerCategory);
        await Assert.That(entry.Level).IsEqualTo(LogLevel.Error);
        await Assert.That(entry.Exception).IsNotNull();
        await Assert.That(entry.Message).Contains("ListBikes");
        await Assert.That(entry.Message).EndsWith(" at bikes.");
    }

    [Test]
    public async Task ADomainErrorIsNotLogged()
    {
        await using var factory = new MyWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var root = await _graphQl.PostAsync(client, "mutation { createTag(tag: { name: \"\", color: RED }) { id } }");

        await Assert.That(_graphQl.ErrorCodes(root)).IsNotEmpty();
        await Assert.That(factory.Log.Entries.Where(e => e.Category == ErrorLoggerCategory || e.Level >= LogLevel.Error)).IsEmpty();
    }

    [Test]
    public async Task ANormalRequestWritesNoDatabaseCommandLog()
    {
        await using var factory = new SqliteWebApplicationFactory();
        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        await _graphQl.DataAsync(client, BikesQuery);

        await Assert.That(factory.Log.Entries.Where(e => e.Category.StartsWith(EfCommandCategory, StringComparison.Ordinal)))
            .IsEmpty();
        await Assert.That(factory.Log.Entries.Where(e => e.Category.StartsWith("HotChocolate", StringComparison.Ordinal)
            && e.Level < LogLevel.Warning)).IsEmpty();
    }
}
