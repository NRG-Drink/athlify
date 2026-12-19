namespace Athlify.Api.Domain.Auth;

public class PasswordPolicyOptions
{
    public const string SectionName = "PasswordPolicy";

    public int MinLength { get; set; } = 8;
    public int MaxLength { get; set; } = 200;
}

// The rule for every password the API accepts: a new password from the settings or one set by an administrator.
