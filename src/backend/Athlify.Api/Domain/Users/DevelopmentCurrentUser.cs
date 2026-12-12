using Athlify.Model.Users;

namespace Athlify.Api.Domain.Users;

/// <summary>
/// Until authentication exists, every request acts as the development user that
/// <see cref="DevelopmentUserProvisioner"/> creates at startup.
/// </summary>
public sealed class DevelopmentCurrentUser : ICurrentUser
{
    public int? UserId { get; set; }
}
