using System.ComponentModel.DataAnnotations;

namespace Athlify.Api.Domain.Auth;

/// <summary>Allowed length of a new password.</summary>
public sealed class PasswordPolicyOptions
{
    public const string SectionName = "PasswordPolicy";

    [Range(1, int.MaxValue)]
    public int MinLength { get; set; } = 8;

    [Range(1, int.MaxValue)]
    public int MaxLength { get; set; } = 200;
}
