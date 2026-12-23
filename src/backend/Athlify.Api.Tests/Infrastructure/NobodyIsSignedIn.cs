using Athlify.Model.Users;

namespace Athlify.Api.Tests.Infrastructure;

/// <summary>For a context that only reads the model or builds the schema, where no query runs.</summary>
public sealed class NobodyIsSignedIn : ICurrentUser
{
    public int? UserId => null;
}
