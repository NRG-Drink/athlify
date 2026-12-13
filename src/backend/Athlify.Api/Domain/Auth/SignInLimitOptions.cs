namespace Athlify.Api.Domain.Auth;

/// <summary>How many failed sign-ins are accepted before further attempts are rejected for a while.</summary>
public sealed class SignInLimitOptions
{
    public const string SectionName = "SignInLimit";

    /// <summary>Failed sign-ins of one account from one client address within a window.</summary>
    public int MaxFailuresPerAccount { get; init; } = 5;

    /// <summary>Failed sign-ins and setup tokens from one client address within a window.</summary>
    public int MaxFailuresPerAddress { get; init; } = 30;

    /// <summary>Length of the window that starts with the first failure.</summary>
    public double WindowMinutes { get; init; } = 15;
}
