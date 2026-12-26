using GreenDonut;
using System.Collections.Concurrent;

namespace Athlify.Api.Tests.Infrastructure;

/// <summary>Records the DataLoader type of each executed batch.</summary>
public sealed class BatchRecorder(ConcurrentQueue<string> batches) : DataLoaderDiagnosticEventListener
{
    public override IDisposable ExecuteBatch<TKey>(IDataLoader dataLoader, IReadOnlyList<TKey> keys)
    {
        batches.Enqueue(dataLoader.GetType().Name);
        return EmptyScope;
    }
}
