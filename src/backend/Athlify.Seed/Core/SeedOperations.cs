using Athlify.Seed.Cli;
using Athlify.Seed.Database;
using Athlify.Seed.Safety;

namespace Athlify.Seed.Core;

/// <summary>Runs validated seed operations for one database target and username.</summary>
public sealed class SeedOperations(
    SeedRegistry registry,
    SeedRunner runner,
    TargetGuard guard,
    ISeedTargetProvider targetProvider,
    ISeedRuntimeConfiguration runtimeConfiguration) : ISeedOperations
{
    public SeedOperationPlan Prepare(SeedRequest request)
    {
        var connectionString = ResolveConnectionString(request);
        var target = DatabaseTarget.From(connectionString);
        var areas = request.Verb switch
        {
            SeedVerb.Status => registry.All,
            SeedVerb.Seed => registry.Resolve(request.Areas, includePrerequisites: true),
            _ => registry.Resolve(request.Areas, includePrerequisites: false),
        };
        var areasToClear = request.IsDestructive
            ? registry.Resolve(request.Areas, includePrerequisites: false).Reverse().Select(area => area.Name).ToArray()
            : [];

        if (request.Verb != SeedVerb.Status)
        {
            guard.EnsureWritable(target, runtimeConfiguration.EnvironmentName, request.Force);
        }

        return new SeedOperationPlan(
            request,
            connectionString,
            target,
            areas.Select(area => area.Name).ToArray(),
            areasToClear);
    }

    private string ResolveConnectionString(SeedRequest request)
    {
        var connectionString = request switch
        {
            { Connection: { } explicitConnection } => explicitConnection,
            { ConnectionName: { } name } => runtimeConfiguration.GetNamedConnection(name),
            _ when !string.IsNullOrWhiteSpace(runtimeConfiguration.ConnectionString) => runtimeConfiguration.ConnectionString,
            _ when runtimeConfiguration.DefaultConnectionName is { } name => runtimeConfiguration.GetNamedConnection(name),
            _ => null,
        };

        return !string.IsNullOrWhiteSpace(connectionString)
            ? connectionString
            : throw new SeedException(
                $"No connection. Pass --connection or --connection-name, set the environment variable {SeedRuntimeConfiguration.ConnectionVariable}, "
                + $"or set a default connection in {SeedRuntimeConfiguration.SettingsFile}.");
    }

    public async Task<SeedOperationResult> RunAsync(
        SeedOperationPlan plan,
        bool destructiveApproved,
        IProgress<AreaResult>? progress,
        CancellationToken cancellationToken)
    {
        if (plan.IsDestructive && !destructiveApproved)
        {
            throw new SeedException("This operation removes rows. Confirm the target and areas before continuing.");
        }

        await using var target = await targetProvider.OpenAsync(plan.ConnectionString, plan.Request.User, cancellationToken);
        var context = new SeedContext(
            target.Db,
            target.UserId,
            plan.Request.Seed,
            plan.Request.ReferenceDate,
            SeedVolumes.For(plan.Request.Size));
        var results = plan.Request.Verb switch
        {
            SeedVerb.Seed => await runner.SeedAsync(
                context,
                plan.Request.Areas,
                plan.Request.Reset,
                cancellationToken,
                progress),
            SeedVerb.Clear => await runner.ClearAsync(context, plan.Request.Areas, cancellationToken, progress),
            _ => await runner.StatusAsync(context, cancellationToken, progress),
        };

        return new SeedOperationResult(plan.Target, plan.Request.User, plan.ResolvedAreas, results);
    }
}
