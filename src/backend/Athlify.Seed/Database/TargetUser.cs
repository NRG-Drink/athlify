using Athlify.Api.Domain.Users;

namespace Athlify.Seed.Database;

/// <summary>The current user of the seed tool's database context: the user whose rows the tool writes.</summary>
public sealed class TargetUser : ICurrentUser
{
    public int? UserId { get; set; }
}
