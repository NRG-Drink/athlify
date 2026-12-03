using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Users;

public enum Language
{
    De,
    En,
}

public enum UserRole
{
    User,
    Admin,
}

/// <summary>An account. An Administrator keeps every regular-user permission and can also manage users.</summary>
public class User : Entity
{
    public string Username { get; set; } = string.Empty;

    /// <summary>Set by the authentication feature; never exposed through the API.</summary>
    public string? PasswordHash { get; set; }

    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public Language Language { get; set; } = Language.De;
    public UserRole Role { get; set; } = UserRole.User;

    /// <summary>The measurements the Body stats chart draws, by key; empty until the user picks some, then the chart shows the weight.</summary>
    public List<string> BodyStatsChartMetrics { get; set; } = [];

    public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
}
