using System.Collections.ObjectModel;
using System.Globalization;
using Athlify.Seed.Cli;
using Athlify.Seed.Core;
using Terminal.Gui.App;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace Athlify.Seed.Tui;

/// <summary>The Terminal.Gui screen for viewing status and running seed and clear operations.</summary>
public sealed class SeedTuiWindow : Runnable
{
    private readonly SeedRegistry registry;
    private readonly ISeedOperations operations;
    private readonly ConnectionChoices connections;
    private readonly CancellationToken cancellationToken;
    private readonly TextField userField;
    private readonly OptionSelector? connectionSelector;
    private readonly ListView areasList;
    private readonly OptionSelector sizeSelector;
    private readonly TextField seedField;
    private readonly TextField referenceDateField;
    private readonly CheckBox resetCheckBox;
    private readonly Label targetLabel;
    private readonly Label messageLabel;
    private readonly Label descriptionLabel;
    private readonly ListView resultsList;
    private readonly Button seedButton;
    private readonly Button clearButton;
    private readonly Button refreshButton;
    private readonly Button quitButton;
    private readonly string[] areaNames;
    private readonly List<AreaResult> currentProgress = [];
    private bool isBusy;
    private bool hasLoaded;
    private readonly ObservableCollection<string> rows = [];

    public int ExitCode { get; private set; }

    public SeedTuiWindow(
        SeedTuiOptions options,
        SeedRegistry registry,
        ISeedOperations operations,
        ConnectionChoices connections,
        CancellationToken cancellationToken)
    {
        this.registry = registry;
        this.operations = operations;
        this.connections = connections;
        this.cancellationToken = cancellationToken;
        Title = "Athlify Sample Data";

        areaNames = registry.KnownNames.ToArray();

        userField = new TextField
        {
            Id = "seed-user",
            Text = options.User,
            X = 10,
            Y = 1,
            Width = 28,
        };
        if (connections.CanPick)
        {
            connectionSelector = new OptionSelector
            {
                Id = "seed-connection",
                X = 13,
                Y = 2,
                Width = Dim.Fill(1),
                Height = 1,
                Orientation = Orientation.Horizontal,
                Values = Enumerable.Range(0, connections.All.Count).ToArray(),
                Labels = connections.All.Select(choice => choice.Label).ToArray(),
            };
            connectionSelector.Value = connections.InitialIndex;
            connectionSelector.ValueChanged += async (_, _) => await GuardHandlerAsync(RefreshStatusAsync);
        }

        areasList = new ListView
        {
            Id = "seed-areas",
            X = 0,
            Y = 0,
            Width = Dim.Fill(),
            Height = Dim.Fill(),
            MarkMultiple = true,
            ShowMarks = true,
            Source = new ListWrapper<string>(new ObservableCollection<string>(areaNames)),
        };
        areasList.Source!.SetMark(0, true);
        areasList.SelectedItem = 0;
        areasList.ValueChanged += (_, _) => ShowDescription();

        sizeSelector = new OptionSelector
        {
            Id = "seed-size",
            X = 7,
            Y = 1,
            Width = Dim.Fill(1),
            Height = 1,
            Orientation = Orientation.Horizontal,
            Values = Enum.GetValues<SeedSize>().Select(size => (int)size).ToArray(),
            Labels = Enum.GetNames<SeedSize>().Select(name => name.ToLowerInvariant()).ToArray(),
        };
        sizeSelector.Value = (int)SeedSize.Default;
        sizeSelector.ValueChanged += (_, _) => ShowDescription();
        seedField = new TextField
        {
            Id = "seed-random-seed",
            Text = SeedCommandLine.DefaultSeed.ToString(CultureInfo.InvariantCulture),
            X = 17,
            Y = 4,
            Width = 16,
        };
        referenceDateField = new TextField
        {
            Id = "seed-reference-date",
            Text = DateOnly.FromDateTime(DateTime.UtcNow).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
            X = 17,
            Y = 5,
            Width = 16,
        };
        resetCheckBox = new CheckBox
        {
            Id = "seed-reset",
            Text = "Reset selected areas before seeding",
            X = 1,
            Y = 6,
        };
        targetLabel = new Label
        {
            Id = "seed-target",
            X = 1,
            Y = 0,
            Width = Dim.Fill(1),
            Height = 2,
            Text = "Database: loading…",
        };
        resultsList = new ListView
        {
            Id = "seed-results",
            X = 0,
            Y = 2,
            Width = Dim.Fill(),
            Height = Dim.Fill(),
            Source = new ListWrapper<string>(rows),
        };
        descriptionLabel = new Label
        {
            Id = "seed-description",
            X = 1,
            Y = Pos.AnchorEnd(6),
            Width = Dim.Fill(1),
            Height = 3,
        };
        messageLabel = new Label
        {
            Id = "seed-message",
            X = 1,
            Y = Pos.AnchorEnd(3),
            Width = Dim.Fill(1),
            Height = 2,
            Text = "Space selects areas, Esc quits. Status counts are a snapshot.",
        };
        seedButton = new Button { Id = "seed-run", Text = "Seed", X = 1, Y = Pos.AnchorEnd(1), Width = 12 };
        clearButton = new Button { Id = "seed-clear", Text = "Clear", X = 14, Y = Pos.AnchorEnd(1), Width = 12 };
        refreshButton = new Button { Id = "seed-refresh", Text = "Refresh status", X = 27, Y = Pos.AnchorEnd(1), Width = 18 };
        quitButton = new Button { Id = "seed-quit", Text = "Quit", X = Pos.AnchorEnd(10), Y = Pos.AnchorEnd(1), Width = 9 };

        seedButton.Accepted += async (_, _) => await GuardHandlerAsync(SeedAsync);
        clearButton.Accepted += async (_, _) => await GuardHandlerAsync(ClearAsync);
        refreshButton.Accepted += async (_, _) => await GuardHandlerAsync(RefreshStatusAsync);
        quitButton.Accepted += (_, _) => App?.RequestStop();

        FrameView areasFrame = new()
        {
            Title = "Areas (Space toggles)",
            TabStop = TabBehavior.TabStop,
            X = 1,
            Y = 3,
            Width = Dim.Percent(45),
            Height = Dim.Fill(6),
        };
        areasFrame.Add(areasList);

        FrameView optionsFrame = new()
        {
            Title = "Seed options",
            TabStop = TabBehavior.TabStop,
            X = Pos.Right(areasFrame) + 1,
            Y = 3,
            Width = Dim.Fill(1),
            Height = 9,
        };
        optionsFrame.Add(
            new Label { Text = "Size:", X = 1, Y = 1 },
            sizeSelector,
            new Label { Text = "Seed:", X = 1, Y = 4 },
            seedField,
            new Label { Text = "Reference date:", X = 1, Y = 5 },
            referenceDateField,
            resetCheckBox);

        FrameView statusFrame = new()
        {
            Title = "Target and operation results",
            TabStop = TabBehavior.TabStop,
            X = Pos.Right(areasFrame) + 1,
            Y = Pos.Bottom(optionsFrame),
            Width = Dim.Fill(1),
            Height = Dim.Fill(6),
        };
        statusFrame.Add(targetLabel, resultsList);

        Add(new Label { Text = "User:", X = 1, Y = 1 }, userField);
        if (connectionSelector is not null)
        {
            Add(new Label { Text = "Connection:", X = 1, Y = 2 }, connectionSelector);
        }

        Add(
            areasFrame,
            optionsFrame,
            statusFrame,
            descriptionLabel,
            messageLabel,
            seedButton,
            clearButton,
            refreshButton,
            quitButton);
        rows.Add("Loading status…");
        ShowDescription();
    }

    protected override void OnIsRunningChanged(bool newIsRunning)
    {
        base.OnIsRunningChanged(newIsRunning);
        if (newIsRunning && !hasLoaded)
        {
            hasLoaded = true;
            _ = GuardHandlerAsync(RefreshStatusAsync);
        }
    }

    protected override bool OnIsRunningChanging(bool oldIsRunning, bool newIsRunning)
    {
        if (oldIsRunning && !newIsRunning && isBusy)
        {
            messageLabel.Text = "Wait for the database operation to finish before quitting.";
            return true;
        }

        return base.OnIsRunningChanging(oldIsRunning, newIsRunning);
    }

    private async Task GuardHandlerAsync(Func<Task> handler)
    {
        try
        {
            await handler();
        }
        catch (Exception)
        {
            ExitCode = 1;
            Ui(() => SetBusy(false, "The operation failed unexpectedly."));
        }
    }

    private async Task RefreshStatusAsync()
    {
        if (isBusy)
        {
            return;
        }

        var user = CurrentUser();
        if (string.IsNullOrWhiteSpace(user))
        {
            messageLabel.Text = "Enter a username before refreshing status.";
            return;
        }

        SetBusy(true, "Loading status…");
        targetLabel.Text = "Database: loading…";
        await GuardAsync(
            async () =>
            {
                var plan = operations.Prepare(CreateRequest(SeedVerb.Status, [], reset: false, user));
                targetLabel.Text = $"DB: {plan.Target}\nUser: {user}";
                var result = await operations.RunAsync(plan, destructiveApproved: false, progress: null, cancellationToken);
                Ui(() =>
                {
                    SetRows(result.Results.Select(Describe));
                    messageLabel.Text = $"Status refreshed for '{user}'. Counts are a snapshot.";
                });
            },
            "Status refresh",
            message => message,
            failureRow: "Status unavailable.");
    }

    private async Task GuardAsync(Func<Task> work, string name, Func<string, string> format, string? failureRow = null)
    {
        try
        {
            await work();
        }
        catch (SeedException exception)
        {
            Ui(() =>
            {
                messageLabel.Text = format(exception.Message);
                if (failureRow is not null)
                {
                    SetRows([failureRow]);
                }
            });
        }
        catch (OperationCanceledException)
        {
            Ui(() => messageLabel.Text = format($"{name} was cancelled."));
            ExitCode = 1;
        }
        catch (Exception)
        {
            Ui(() => messageLabel.Text = format($"{name} failed unexpectedly."));
            ExitCode = 1;
        }
        finally
        {
            Ui(() => SetBusy(false));
        }
    }

    private async Task SeedAsync()
    {
        if (isBusy || ReadSeedRequest() is not { } request)
        {
            return;
        }

        await ExecuteAsync(request);
    }

    private async Task ClearAsync()
    {
        if (isBusy)
        {
            return;
        }

        var areas = SelectedAreas();
        if (areas.Count == 0)
        {
            messageLabel.Text = "Select at least one area before clearing.";
            return;
        }

        await ExecuteAsync(CreateRequest(SeedVerb.Clear, areas, reset: false, CurrentUser()));
    }

    private async Task ExecuteAsync(SeedRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.User))
        {
            messageLabel.Text = "Enter a username before continuing.";
            return;
        }

        SeedOperationPlan plan;
        try
        {
            plan = operations.Prepare(request);
        }
        catch (SeedException exception)
        {
            messageLabel.Text = exception.Message;
            return;
        }

        targetLabel.Text = $"DB: {plan.Target}\nUser: {request.User}";
        SetRows([$"Operation: {request.Verb}", $"Areas: {string.Join(", ", plan.ResolvedAreas)}"]);
        if (plan.IsDestructive && !ConfirmDestructive(plan))
        {
            messageLabel.Text = "Operation cancelled; no rows were changed.";
            return;
        }

        SetBusy(true, $"Running {request.Verb.ToString().ToLowerInvariant()}…");
        await GuardAsync(
            async () =>
            {
                var result = await operations.RunAsync(plan, destructiveApproved: true, CreateProgress(), cancellationToken);
                var status = await TryReadStatusAsync(request.User);
                Ui(() =>
                {
                    var operationRows = result.Results.Select(Describe);
                    SetRows(status is null
                        ? operationRows
                        : operationRows.Append("Current status counts:").Concat(status.Select(Describe)));
                    messageLabel.Text = status is null
                        ? $"{request.Verb} completed, but the status refresh failed."
                        : $"{request.Verb} completed for '{request.User}'.";
                });
            },
            "Operation",
            WithPartialNotice);
    }

    private string WithPartialNotice(string message) => currentProgress.Count == 0
        ? message
        : $"{message} Areas listed above were already committed.";

    private async Task<IReadOnlyList<AreaResult>?> TryReadStatusAsync(string user)
    {
        try
        {
            var plan = operations.Prepare(CreateRequest(SeedVerb.Status, [], reset: false, user));
            return (await operations.RunAsync(plan, destructiveApproved: false, progress: null, cancellationToken)).Results;
        }
        catch (Exception exception) when (exception is SeedException or OperationCanceledException)
        {
            return null;
        }
        catch (Exception)
        {
            ExitCode = 1;
            return null;
        }
    }

    private SeedRequest? ReadSeedRequest()
    {
        var areas = SelectedAreas();
        if (areas.Count == 0)
        {
            messageLabel.Text = "Select at least one area before seeding.";
            return null;
        }

        if (!int.TryParse(seedField.Text?.ToString(), NumberStyles.Integer, CultureInfo.InvariantCulture, out var seed))
        {
            messageLabel.Text = "Seed must be an integer.";
            return null;
        }

        if (!DateOnly.TryParseExact(
                referenceDateField.Text?.ToString(),
                "yyyy-MM-dd",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var referenceDate))
        {
            messageLabel.Text = "Reference date must use yyyy-MM-dd.";
            return null;
        }

        return CreateRequest(SeedVerb.Seed, areas, resetCheckBox.Value == CheckState.Checked, CurrentUser()) with
        {
            Size = SelectedSize(),
            Seed = seed,
            ReferenceDate = referenceDate,
        };
    }

    private SeedRequest CreateRequest(SeedVerb verb, IReadOnlyList<string> areas, bool reset, string user) => new(
        verb,
        areas,
        SeedSize.Default,
        SeedCommandLine.DefaultSeed,
        DateOnly.FromDateTime(DateTime.UtcNow),
        user,
        Connection: null,
        Reset: reset,
        Force: false,
        Yes: false,
        ConnectionName: CurrentConnectionName());

    private string CurrentUser() => userField.Text?.ToString() ?? string.Empty;

    private string? CurrentConnectionName() =>
        connections.All.ElementAtOrDefault(connectionSelector?.Value ?? connections.InitialIndex)?.Name;

    private SeedSize SelectedSize() => (SeedSize)(sizeSelector.Value ?? (int)SeedSize.Default);

    private void ShowDescription() => descriptionLabel.Text = registry.Describe(
        areaNames[Math.Clamp(areasList.SelectedItem ?? 0, 0, areaNames.Length - 1)],
        SeedVolumes.For(SelectedSize()));

    private IReadOnlyList<string> SelectedAreas() => areasList.GetAllMarkedItems()
        .Where(index => index >= 0 && index < areaNames.Length)
        .Select(index => areaNames[index])
        .ToArray();

    private bool ConfirmDestructive(SeedOperationPlan plan)
    {
        using var dialog = new SeedConfirmationDialog(plan);
        App!.Run(dialog);
        return dialog.Result;
    }

    private UiProgress CreateProgress()
    {
        currentProgress.Clear();
        return new UiProgress(area => Ui(() =>
        {
            currentProgress.Add(area);
            rows.Add(Describe(area));
            messageLabel.Text = $"Completed {area.Area}; continuing…";
        }));
    }

    private void Ui(Action action)
    {
        if (App is { } app)
        {
            app.Invoke(action);
        }
        else
        {
            action();
        }
    }

    private void SetRows(IEnumerable<string> items)
    {
        var snapshot = items.ToArray();
        rows.Clear();
        foreach (var item in snapshot)
        {
            rows.Add(item);
        }
    }

    private void SetBusy(bool busy, string? message = null)
    {
        isBusy = busy;
        foreach (var control in new View?[]
                 {
                     userField, connectionSelector, areasList, sizeSelector, seedField, referenceDateField, resetCheckBox,
                     seedButton, clearButton, refreshButton, quitButton,
                 })
        {
            control?.Enabled = !busy;
        }

        if (message is not null)
        {
            messageLabel.Text = message;
        }
    }

    private static string Describe(AreaResult result) => $"{result.Area}: {result.Summary}";
}
