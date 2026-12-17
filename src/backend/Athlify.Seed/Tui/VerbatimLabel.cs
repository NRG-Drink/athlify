using System.Text;
using Terminal.Gui.Views;

namespace Athlify.Seed.Tui;

/// <summary>A label that shows names as they are; a plain label takes an underscore as the hotkey marker and hides it.</summary>
internal sealed class VerbatimLabel : Label
{
    public VerbatimLabel() => HotKeySpecifier = new Rune(0xFFFF);
}
