using Athlify.Model.Auth;
using Athlify.Model.Common;

namespace Athlify.Model.Users;

/// <summary>A user account.</summary>
public sealed class User : Entity
{
    public string Username { get; set; } = string.Empty;

    /// <summary>Set by the authentication feature; never exposed through the API.</summary>
    public string? PasswordHash { get; set; }

    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public Language Language { get; set; } = Language.De;
    public UserRole Role { get; set; } = UserRole.User;

    /// <summary>Keys of the measurements the Body stats chart draws.</summary>
    public List<string> BodyStatsChartMetrics { get; set; } = [];

    public ICollection<RefreshToken> RefreshTokens { get; set; } = [];
}
