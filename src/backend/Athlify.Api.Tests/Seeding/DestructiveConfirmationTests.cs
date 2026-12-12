using Athlify.Seed.Tui;

namespace Athlify.Api.Tests.Seeding;

public class DestructiveConfirmationTests
{
    [Test]
    [Arguments("CLEAR", true)]
    [Arguments("  CLEAR ", true)]
    [Arguments("clear", false)]
    [Arguments("RESET", false)]
    [Arguments("", false)]
    [Arguments(null, false)]
    public async Task OnlyTheExactPhraseIsAccepted(string? input, bool expected)
    {
        await Assert.That(new DestructiveConfirmation("CLEAR").Accepts(input)).IsEqualTo(expected);
    }
}
