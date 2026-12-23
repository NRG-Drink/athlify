using Athlify.Model.Tags;
using System.CommandLine;
using Athlify.Seed.Cli;
using Athlify.Seed.Core;
using Athlify.Seed.Database;
using Athlify.Seed.Safety;
using Athlify.Seed.Seeders;
using Athlify.Seed.Seeders.Help;
using Athlify.Seed.Tui;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace Athlify.Seed;

/// <summary>The entry point of the seed tool: it loads the settings and sets up the host.</summary>
public sealed class Program
{
    /// <summary>The optional, untracked file with named connections, next to the built tool.</summary>
    public const string SettingsFile = "appsettings.json";

    public static async Task<int> Main(string[] args)
    {
        try
        {
            using var host = CreateHost(Console.Out, Console.In);
            var root = host.Services.GetRequiredService<SeedCommandLine>().Build();
            return await root.Parse(args).InvokeAsync();
        }
        catch (SeedException exception)
        {
            await Console.Out.WriteLineAsync($"Error: {exception.Message}");
            return 1;
        }
    }

    public static IHost CreateHost(TextWriter output, TextReader input, string? settingsDirectory = null)
    {
        var builder = Host.CreateEmptyApplicationBuilder(new HostApplicationBuilderSettings
        {
            ContentRootPath = settingsDirectory ?? AppContext.BaseDirectory,
        });
        LoadConfiguration(builder.Configuration);
        AddServices(builder.Services, output, input);
        return builder.Build();
    }

    private static void LoadConfiguration(ConfigurationManager configuration)
    {
        try
        {
            configuration.AddJsonFile(SettingsFile, optional: true, reloadOnChange: false);
        }
        catch (Exception exception) when (exception is InvalidDataException or IOException or UnauthorizedAccessException)
        {
            throw new SeedException($"The file {SettingsFile} cannot be read. Check that it is valid JSON.");
        }

        configuration.AddEnvironmentVariables();
    }

    private static void AddServices(IServiceCollection services, TextWriter output, TextReader input)
    {
        services.AddSingleton(output);
        services.AddSingleton(input);
        services.AddSingleton<SampleTags>();
        services.AddSingleton<SampleTypes>();
        services.AddSingleton<InitialTagsAndTypes>();
        services.AddSingleton<ActivityFaker>();
        services.AddSingleton<TssActivities>();
        services.AddSingleton<HelpSeason>();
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
        services.AddSingleton<ISeeder, HelpTagSeeder>();
        services.AddSingleton<ISeeder, HelpBikeSeeder>();
        services.AddSingleton<ISeeder, HelpGadgetSeeder>();
        services.AddSingleton<ISeeder, HelpActivitySeeder>();
        services.AddSingleton<ISeeder, HelpEventSeeder>();
        services.AddSingleton<ISeeder, HelpBodyStatsSeeder>();
        services.AddSingleton<ISeeder, HelpMaintenanceCycleSeeder>();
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
    }
}
