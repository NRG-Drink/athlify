namespace Athlify.Api.Domain.Users;

/// <summary>Configuration section <c>Athlify:DevelopmentUser</c>.</summary>
public sealed record DevelopmentUserOptions
{
    public const string SectionName = "Athlify:DevelopmentUser";

    public string FirstName { get; set; } = "Athlify";
    public string LastName { get; set; } = "Admin";
    public string Username { get; init; } = "admin";
    public string Password { get; init; } = "admin";

    /// <summary>The regular development account.</summary>
    public DevelopmentRegularUserOptions RegularUser { get; init; } = new();
}
