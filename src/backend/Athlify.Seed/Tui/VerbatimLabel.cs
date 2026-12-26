using System.Text;
using Terminal.Gui.Views;

namespace Athlify.Seed.Tui;

/// <summary>A label that does not treat underscores as hotkey markers.</summary>
internal sealed class VerbatimLabel : Label
{
    public VerbatimLabel() => HotKeySpecifier = new Rune(0xFFFF);
}
