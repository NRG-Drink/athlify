namespace Athlify.Seed.Core;

/// <summary>An expected failure whose message tells the operator what to do; the tool prints it without a stack trace.</summary>
public sealed class SeedException(string message) : Exception(message);
