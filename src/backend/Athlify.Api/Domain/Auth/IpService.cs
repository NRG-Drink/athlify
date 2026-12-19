using System.Net;
using System.Net.Sockets;

namespace Athlify.Api.Domain.Auth;

/// <summary>Identifies the client address of a request.</summary>
public class IpService : IIpService
{
    /// <summary>Stands in for a connection without a remote address.</summary>
    private const string Unknown = "unknown";

    /// <summary>IPv6 prefix bytes that identify a client's /64 network.</summary>
    private const int IPv6NetworkBytes = 8;

    public string GetIpAddress(HttpContext? httpContext)
        => httpContext?.Connection.RemoteIpAddress?.ToString() ?? Unknown;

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

    private static string ToIPv6NetworkKey(IPAddress address)
    {
        var bytes = address.GetAddressBytes();
        Array.Clear(bytes, IPv6NetworkBytes, bytes.Length - IPv6NetworkBytes);
        var ipAddress = new IPAddress(bytes);
        return $"{ipAddress}/64";
    }
}
