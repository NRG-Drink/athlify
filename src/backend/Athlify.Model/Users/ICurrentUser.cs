using Athlify.Model.Common;

namespace Athlify.Model.Users;

/// <summary>The signed-in user of the current request.</summary>
public interface ICurrentUser
{
    /// <summary>Internal id of the signed-in user.</summary>
    int? UserId { get; }
}
