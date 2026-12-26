using Athlify.Model.Users;
using Microsoft.AspNetCore.Http;
using System.Security.Claims;

namespace Athlify.Api.Tests.Infrastructure;

/// <summary>Acts as the user in <see cref="Header"/>, or else as the user of the image cookie.</summary>
public class TestCurrentUser(IHttpContextAccessor httpContextAccessor) : ICurrentUser
{
    public const string Header = "X-Test-User-Id";

    public int? UserId
        => int.TryParse(
            httpContextAccessor.HttpContext?.Request.Headers[Header] is { Count: 1 } value
                ? value[0]
                : httpContextAccessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var id)
            ? id
            : throw Athlify.Api.Domain.Common.DomainGraphQLException.NotAuthenticated();
}
