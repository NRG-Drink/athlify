using System.ComponentModel.DataAnnotations;

namespace Athlify.Api.Domain.Auth;

/// <summary>Failed sign-ins accepted before further attempts are rejected for a while.</summary>
public sealed class SignInLimitOptions
{
    public const string SectionName = "SignInLimit";

    /// <summary>Failed sign-ins of one account from one client address per window.</summary>
    [Range(1, int.MaxValue)]
    public int MaxFailuresPerAccount { get; init; } = 5;

    /// <summary>Failed sign-ins and setup tokens from one client address per window.</summary>
    [Range(1, int.MaxValue)]
    public int MaxFailuresPerAddress { get; init; } = 30;

    /// <summary>Window length, starting with the first failure.</summary>
    [Range(double.Epsilon, double.MaxValue)]
    public double WindowMinutes { get; init; } = 15;
}
