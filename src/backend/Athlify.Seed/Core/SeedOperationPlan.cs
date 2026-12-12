using Athlify.Seed.Cli;
using Athlify.Seed.Safety;

namespace Athlify.Seed.Core;

/// <summary>A validated operation target and the areas the runner will affect.</summary>
public sealed class SeedOperationPlan
{
    internal SeedOperationPlan(
        SeedRequest request,
        string connectionString,
        DatabaseTarget target,
        IReadOnlyList<string> resolvedAreas,
        IReadOnlyList<string> areasToClear)
    {
        Request = request;
        ConnectionString = connectionString;
        Target = target;
        ResolvedAreas = resolvedAreas;
        AreasToClear = areasToClear;
    }

    public SeedRequest Request { get; }
    public DatabaseTarget Target { get; }
    public IReadOnlyList<string> ResolvedAreas { get; }
    public IReadOnlyList<string> AreasToClear { get; }
    internal string ConnectionString { get; }
    public bool IsDestructive => Request.IsDestructive;
}
