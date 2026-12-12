using Athlify.Seed.Cli;

namespace Athlify.Seed.Core;

/// <summary>Prepares and executes a seed operation independently of its presentation adapter.</summary>
public interface ISeedOperations
{
    SeedOperationPlan Prepare(SeedRequest request);

    Task<SeedOperationResult> RunAsync(
        SeedOperationPlan plan,
        bool destructiveApproved,
        IProgress<AreaResult>? progress,
        CancellationToken cancellationToken);
}
