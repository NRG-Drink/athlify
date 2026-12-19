using Microsoft.Extensions.Logging;

namespace Athlify.Api.Tests.Infrastructure;

public sealed class CollectingLogger<T> : ILogger<T>
{
    /// <summary>Every message logged so far, as <c>Level: text</c>.</summary>
    public List<string> Messages { get; } = [];

    public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

    public bool IsEnabled(LogLevel logLevel) => true;

    public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        => Messages.Add($"{logLevel}: {formatter(state, exception)}");
}
