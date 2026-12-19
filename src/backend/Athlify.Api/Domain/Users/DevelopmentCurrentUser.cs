using Athlify.Model.Users;

namespace Athlify.Api.Domain.Users;

/// <summary>Acts as the development user on every request.</summary>
public sealed class DevelopmentCurrentUser : ICurrentUser
{
    public int? UserId { get; set; }
}
