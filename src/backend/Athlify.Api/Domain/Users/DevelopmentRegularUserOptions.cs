namespace Athlify.Api.Domain.Users;

/// <summary>Settings of the regular development account.</summary>
public sealed record DevelopmentRegularUserOptions
{
    public string FirstName { get; set; } = "Athlify";
    public string LastName { get; set; } = "User";
    public string Username { get; init; } = "user";
    public string Password { get; init; } = "user";
}
