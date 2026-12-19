namespace Athlify.Api.Domain.Auth;

public interface IIpService
{
    string GetIpAddress(HttpContext? httpContext);
    string ToRateLimitKey(HttpContext? httpContext);
}
