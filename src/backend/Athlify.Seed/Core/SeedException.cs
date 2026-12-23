namespace Athlify.Seed.Core;

/// <summary>An expected failure, printed without a stack trace.</summary>
public sealed class SeedException(string message) : Exception(message);
