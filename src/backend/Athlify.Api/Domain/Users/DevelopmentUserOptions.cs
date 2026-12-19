namespace Athlify.Api.Domain.Users;

/// <summary>Configuration section <c>Athlify:DevelopmentUser</c>.</summary>
public record DevelopmentUserOptions
{
    public const string Section = "Athlify:DevelopmentUser";

    public string FirstName { get; set; } = "Athlify";
    public string LastName { get; set; } = "Admin";
    public string Username { get; init; } = "admin";
    public string Password { get; init; } = "admin";

    /// <summary>The regular (non-administrator) development account, configured under <c>Athlify:DevelopmentUser:RegularUser</c>.</summary>
    public DevelopmentRegularUserOptions RegularUser { get; init; } = new();
}
