using Athlify.Api.Domain.Auth;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;

namespace Athlify.Api.Tests.Auth.Misc;

[Category("#Unit")]
[Category("Auth")]
public sealed class SetupStateTests
{
    private static AthlifyDbContext NewDb()
        => new(
            new DbContextOptionsBuilder<AthlifyDbContext>().UseInMemoryDatabase($"setup-state-{Guid.NewGuid()}").Options,
            new AuthApiFactory.TestCurrentUser());

    [Test]
    public async Task InitializeAsync_WithoutAdministrator_LogsTheTokenOnceAsAWarning()
    {
        var logger = new CollectingLogger<SetupState>();
        var state = new SetupState(logger);
        await using var db = NewDb();

        await state.InitializeAsync(db, CancellationToken.None);

        await Assert.That(logger.Messages).Count().IsEqualTo(1);
        await Assert.That(logger.Messages[0]).StartsWith("Warning:").And.Contains(state.Token!);
        await Assert.That(state.Token!.Length).IsGreaterThanOrEqualTo(43);
    }

    [Test]
    public async Task InitializeAsync_WithAnAdministrator_LogsNothingAndDropsTheToken()
    {
        var logger = new CollectingLogger<SetupState>();
        var state = new SetupState(logger);
        await using var db = NewDb();
        db.Users.Add(new User { Username = "root", Role = UserRole.Admin });
        await db.SaveChangesAsync();

        await state.InitializeAsync(db, CancellationToken.None);

        await Assert.That(logger.Messages).IsEmpty();
        await Assert.That(state.Token).IsNull();
    }

    [Test]
    public async Task InitializeAsync_WhenTheDatabaseCannotBeRead_StillLogsTheToken()
    {
        var logger = new CollectingLogger<SetupState>();
        var state = new SetupState(logger);
        var db = NewDb();
        await db.DisposeAsync();

        await state.InitializeAsync(db, CancellationToken.None);

        await Assert.That(logger.Messages.Count(m => m.Contains(state.Token!))).IsEqualTo(1);
        await Assert.That(logger.Messages.Count).IsEqualTo(2);
    }

    [Test]
    public async Task EveryStartGetsADifferentToken()
    {
        var first = new SetupState(NullLogger<SetupState>.Instance);
        var second = new SetupState(NullLogger<SetupState>.Instance);

        await Assert.That(first.Token).IsNotEqualTo(second.Token);
    }

    [Test]
    public async Task MatchesToken_AcceptsOnlyTheTokenIgnoringSurroundingWhitespace()
    {
        var state = new SetupState(NullLogger<SetupState>.Instance);
        var token = state.Token!;

        await Assert.That(state.MatchesToken(token)).IsTrue();
        await Assert.That(state.MatchesToken($"  {token}\n")).IsTrue();
        await Assert.That(state.MatchesToken(null)).IsFalse();
        await Assert.That(state.MatchesToken(string.Empty)).IsFalse();
        await Assert.That(state.MatchesToken(token[..^1])).IsFalse();
        await Assert.That(state.MatchesToken(token + "x")).IsFalse();
    }

    [Test]
    public async Task MatchesToken_AfterTheSetup_IsAlwaysFalse()
    {
        var state = new SetupState(NullLogger<SetupState>.Instance);
        var token = state.Token!;

        state.MarkInitialized();

        await Assert.That(state.MatchesToken(token)).IsFalse();
    }
}
