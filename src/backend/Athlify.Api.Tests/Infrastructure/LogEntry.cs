using Microsoft.Extensions.Logging;

namespace Athlify.Api.Tests.Infrastructure;

/// <summary>One message that a test host logged.</summary>
public sealed record LogEntry(string Category, LogLevel Level, string Message, Exception? Exception);
