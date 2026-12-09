using Athlify.Api.Domain.Tags;
using System.CommandLine;
using Athlify.Seed.Cli;
using Athlify.Seed.Core;
using Athlify.Seed.Database;
using Athlify.Seed.Safety;
using Athlify.Seed.Seeders;
using Athlify.Seed.Tui;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Seed;

/// <summary>The entry point; it is not called <c>Program</c> because the test project also references the API's <c>Program</c>.</summary>
public sealed class SeedApplication
{
    public static async Task<int> Main(string[] args)
    {
        await using var services = CreateServices(Console.Out, Console.In);
        var root = services.GetRequiredService<SeedCommandLine>().Build();
        return await root.Parse(args).InvokeAsync();
    }

    public static ServiceProvider CreateServices(TextWriter output, TextReader input)
    {
        var services = new ServiceCollection();
        services.AddSingleton(output);
        services.AddSingleton(input);
        services.AddSingleton<SampleTags>();
        services.AddSingleton<SampleTypes>();
        services.AddSingleton<InitialTagsAndTypes>();
        services.AddSingleton<ActivityFaker>();
        services.AddSingleton<TssActivities>();
        services.AddSingleton<ISeeder, TagSeeder>();
        services.AddSingleton<ISeeder, ActivitySeeder>();
        services.AddSingleton<ISeeder, MergedActivitySeeder>();
        services.AddSingleton<ISeeder, BodyStatsSeeder>();
        services.AddSingleton<ISeeder, EventSeeder>();
        services.AddSingleton<ISeeder, BikeSeeder>();
        services.AddSingleton<ISeeder, GadgetSeeder>();
        services.AddSingleton<ISeeder, MaintenanceCycleSeeder>();
        services.AddSingleton<ISeeder, AssignmentSeeder>();
        services.AddSingleton<ISeeder, TssScenarioSeeder>();
        services.AddSingleton<ISeeder, TssStorySeeder>();
        services.AddSingleton<SeedRegistry>();
        services.AddSingleton<SeedRunner>();
        services.AddSingleton<TargetGuard>();
        services.AddSingleton<ISeedTargetProvider, TargetDatabase>();
        services.AddSingleton<ISeedRuntimeConfiguration, SeedRuntimeConfiguration>();
        services.AddSingleton<ISeedOperations, SeedOperations>();
        services.AddSingleton<ISeedCommandHandler, SeedCommandHandler>();
        services.AddSingleton<IInteractiveTerminal, ConsoleInteractiveTerminal>();
        services.AddSingleton<ISeedTuiHost, SeedTuiHost>();
        services.AddSingleton<SeedCommandLine>();
        return services.BuildServiceProvider();
    }
}
