using System.Net;
using System.Net.Sockets;

namespace Athlify.Api.Domain.Auth;

public interface IIpService
{
    string GetIpAddress(HttpContext? httpContext);
    string ToRateLimitKey(HttpContext? httpContext);
}

/// <summary>Names the client a request comes from, by its exact address or by the key of the sign-in limit.</summary>
public class IpService : IIpService
{
    /// <summary>Stands in for a connection without a remote address.</summary>
    private const string Unknown = "unknown";

    /// <summary>Bytes of an IPv6 address that name its /64 network, which one client usually owns as a whole.</summary>
    private const int IPv6NetworkBytes = 8;

    public string GetIpAddress(HttpContext? httpContext)
        => httpContext?.Connection.RemoteIpAddress?.ToString() ?? Unknown;

    /// <summary>One key per client, so that switching between its addresses does not reset the sign-in limit.</summary>
    public string ToRateLimitKey(HttpContext? httpContext)
        => httpContext?.Connection.RemoteIpAddress switch
        {
            null => Unknown,
            { IsIPv4MappedToIPv6: true } address => ToIPv4Key(address),
            { AddressFamily: AddressFamily.InterNetworkV6 } address => ToIPv6NetworkKey(address),
            var address => address.ToString(),
        };

    private static string ToIPv4Key(IPAddress address)
        => address.MapToIPv4().ToString();

    /// <summary>The first 64 of 128 bits, such as <c>2001:db8:1:2::/64</c>: one client can use any address in that range.</summary>
    private static string ToIPv6NetworkKey(IPAddress address)
    {
        var bytes = address.GetAddressBytes();
        Array.Clear(bytes, IPv6NetworkBytes, bytes.Length - IPv6NetworkBytes);
        var ipAddress = new IPAddress(bytes);
        return $"{ipAddress}/64";
    }
}
