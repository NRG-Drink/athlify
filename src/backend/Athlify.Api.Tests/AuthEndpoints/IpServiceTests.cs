using System.Net;
using Athlify.Api.Domain.Auth;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.AuthEndpoints;

/// <summary>Runs once for every implementation listed in <see cref="Implementations"/>.</summary>
[Category("Auth")]
[MethodDataSource(nameof(Implementations))]
public sealed class IpServiceTests(IIpService ipService)
{
    public static IEnumerable<Func<IIpService>> Implementations()
    {
        var services = new ServiceCollection()
            .AddSingleton<IIpService, IpService>()
            .BuildServiceProvider();

        return services.GetServices<IIpService>().Select(service => new Func<IIpService>(() => service));
    }

    private static HttpContext From(string? address)
        => new DefaultHttpContext
        {
            Connection = { RemoteIpAddress = address is null ? null : IPAddress.Parse(address) },
        };

    [Test]
    [Arguments("198.51.100.1")]
    [Arguments("2001:db8:1:2::1")]
    public async Task TheIpAddressIsTheExactRemoteAddress(string address)
        => await Assert.That(ipService.GetIpAddress(From(address))).IsEqualTo(address);

    [Test]
    public async Task WithoutARemoteAddressOrRequest_TheIpAddressIsUnknown()
    {
        await Assert.That(ipService.GetIpAddress(From(null))).IsEqualTo("unknown");
        await Assert.That(ipService.GetIpAddress(null)).IsEqualTo("unknown");
    }

    [Test]
    [Arguments("198.51.100.1", "198.51.100.1")]
    [Arguments("::ffff:198.51.100.1", "198.51.100.1")]
    [Arguments("2001:db8:1:2::1", "2001:db8:1:2:ffff:ffff:ffff:ffff")]
    [Arguments(null, null)]
    public async Task OneClientHasOneRateLimitKey(string? first, string? second)
        => await Assert.That(ipService.ToRateLimitKey(From(first))).IsEqualTo(ipService.ToRateLimitKey(From(second)));

    [Test]
    [Arguments("198.51.100.1", "198.51.100.2")]
    [Arguments("::ffff:198.51.100.1", "::ffff:198.51.100.2")]
    [Arguments("2001:db8:1:2::1", "2001:db8:1:3::1")]
    [Arguments("198.51.100.1", null)]
    public async Task DifferentClientsHaveDifferentRateLimitKeys(string? first, string? second)
        => await Assert.That(ipService.ToRateLimitKey(From(first))).IsNotEqualTo(ipService.ToRateLimitKey(From(second)));
}
