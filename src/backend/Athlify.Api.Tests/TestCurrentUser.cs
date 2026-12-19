using Athlify.Model.Users;
using Microsoft.AspNetCore.Http;

namespace Athlify.Api.Tests;

// TUnit Docs: https://tunit.dev/docs/examples/aspnet

/// <summary>Acts as the user whose id the request sends in <see cref="Header"/>.</summary>
public class TestCurrentUser(IHttpContextAccessor httpContextAccessor) : ICurrentUser
{
    public const string Header = "X-Test-User-Id";

    public int? UserId
        => httpContextAccessor.HttpContext?.Request.Headers[Header] is { Count: 1 } value
        && int.TryParse(value[0], out var id)
            ? id
            : throw Athlify.Api.Domain.Common.DomainErrors.NotAuthenticated();
}
