using Athlify.Model.Common;

namespace Athlify.Model.Users;

/// <summary>
/// The signed-in user of the current request. Every ownership check reads the user from here, so the
/// authentication feature only has to provide another implementation.
/// </summary>
public interface ICurrentUser
{
    /// <summary>Internal id of the signed-in user.</summary>
    /// <exception cref="DomainException">With code <c>NOT_AUTHENTICATED</c> when nobody is signed in.</exception>
    int? UserId { get; }
}
