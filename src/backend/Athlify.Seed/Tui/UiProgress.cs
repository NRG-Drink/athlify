using Athlify.Seed.Core;

namespace Athlify.Seed.Tui;

/// <summary>Forwards each completed area to a callback that marshals it onto the UI thread.</summary>
internal sealed class UiProgress(Action<AreaResult> report) : IProgress<AreaResult>
{
    public void Report(AreaResult value) => report(value);
}
