using Athlify.Seed.Cli;
using Athlify.Seed.Core;
using Terminal.Gui.App;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace Athlify.Seed.Tui;

/// <summary>Shows the target and areas of a destructive plan and returns whether the operator typed its phrase.</summary>
internal sealed class SeedConfirmationDialog : Runnable<bool>
{
    private readonly TextField phraseField;
    private readonly Label errorLabel;

    public SeedConfirmationDialog(SeedOperationPlan plan)
    {
        var confirmation = DestructiveConfirmation.For(plan);
        var detail = plan.Request.Verb == SeedVerb.Clear
            ? "This removes every row in these areas, including real user data and sample data."
            : $"This removes every row in these areas, then seeds: {string.Join(", ", plan.ResolvedAreas)}.";
        Title = "Confirm destructive operation";
        Width = 70;
        Height = 14;
        Add(
            new VerbatimLabel { Text = $"Target: {plan.Target}", X = 1, Y = 1, Width = Dim.Fill(1) },
            new VerbatimLabel { Text = $"User: {plan.Request.User}", X = 1, Y = 2, Width = Dim.Fill(1) },
            new Label { Text = $"Areas: {string.Join(", ", plan.AreasToClear)}", X = 1, Y = 3, Width = Dim.Fill(1), Height = 2 },
            new Label { Text = detail, X = 1, Y = 5, Width = Dim.Fill(1), Height = 2 },
            new Label { Text = $"Type {confirmation.Phrase} to continue:", X = 1, Y = 8 },
            phraseField = new TextField { Id = "seed-confirmation-phrase", X = 25, Y = 8, Width = 20 },
            errorLabel = new Label { X = 1, Y = 9, Width = Dim.Fill(1) });

        Button confirmButton = new() { Text = confirmation.Phrase, X = 34, Y = 11, Width = 14 };
        Button cancelButton = new() { Text = "Cancel", X = 50, Y = 11, Width = 12 };
        confirmButton.Accepted += (_, _) =>
        {
            if (!confirmation.Accepts(phraseField.Text?.ToString()))
            {
                errorLabel.Text = $"Type {confirmation.Phrase} exactly to confirm.";
                phraseField.SetFocus();
                return;
            }

            Result = true;
            App!.RequestStop();
        };
        cancelButton.Accepted += (_, _) => App!.RequestStop();
        Add(confirmButton, cancelButton);
    }
}
