using Athlify.Model.Users;

namespace Athlify.Api.Tests;

// TUnit Docs: https://tunit.dev/docs/examples/aspnet

/// <summary>For a context that only reads the model or builds the schema, where no query runs.</summary>
public sealed class NobodyIsSignedIn : ICurrentUser
{
    public int? UserId => null;
}
