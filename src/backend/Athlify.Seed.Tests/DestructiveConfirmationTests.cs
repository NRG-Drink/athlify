using Athlify.Seed.Tui;

namespace Athlify.Seed.Tests;

[Category("#Unit")]
[Category("Seed")]
public class DestructiveConfirmationTests
{
    [Test]
    [Arguments("  CLEAR ", true)]
    [Arguments("clear", false)]
    [Arguments("RESET", false)]
    public async Task OnlyTheExactPhraseIsAccepted(string? input, bool expected) => await Assert.That(new DestructiveConfirmation("CLEAR").Accepts(input)).IsEqualTo(expected);
}
