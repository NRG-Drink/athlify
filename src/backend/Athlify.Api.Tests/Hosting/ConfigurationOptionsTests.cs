using Athlify.Api.Domain.Auth;
using Athlify.Api.Domain.Images;
using Athlify.Api.Hosting;

namespace Athlify.Api.Tests.Hosting;

[Category("#Unit")]
[Category("Platform")]
public sealed class ConfigurationOptionsTests
{
    [Test]
    public async Task DefaultsKeepTheValuesThatWereHardCoded()
    {
        var graphQl = new GraphQlOptions();
        var photos = new VehiclePhotoOptions();
        var auth = new AuthOptions();

        await Assert.That(graphQl.DefaultPageSize).IsEqualTo(100);
        await Assert.That(graphQl.MaxPageSize).IsEqualTo(200);
        await Assert.That(graphQl.MaxFieldCost).IsEqualTo(10_000_000d);
        await Assert.That(graphQl.MaxTypeCost).IsEqualTo(10_000_000d);
        await Assert.That(photos.MaxFileSizeBytes).IsEqualTo(5 * 1024 * 1024);
        await Assert.That(auth.EffectiveRefreshCookieName).IsEqualTo("refreshToken");
        await Assert.That(graphQl.IsValid() && photos.IsValid() && auth.IsValid()).IsTrue();
    }

    [Test]
    [Arguments(0, 200, 1d, 1d)]
    [Arguments(201, 200, 1d, 1d)]
    [Arguments(100, 200, 0d, 1d)]
    [Arguments(100, 200, 1d, -1d)]
    public async Task GraphQlLimitsOutOfRangeAreInvalid(int defaultPage, int maxPage, double fieldCost, double typeCost)
    {
        var options = new GraphQlOptions
        {
            DefaultPageSize = defaultPage,
            MaxPageSize = maxPage,
            MaxFieldCost = fieldCost,
            MaxTypeCost = typeCost,
        };

        await Assert.That(options.IsValid()).IsFalse();
    }

    [Test]
    [Arguments(0)]
    [Arguments(-5)]
    public async Task PhotoLimitMustBePositive(int bytes)
    {
        await Assert.That(new VehiclePhotoOptions { MaxFileSizeBytes = bytes }.IsValid()).IsFalse();
    }

    [Test]
    [Arguments("", "refreshToken", true)]
    [Arguments("  ", "refreshToken", true)]
    [Arguments("athlify_refresh", "athlify_refresh", true)]
    [Arguments("bad name", "bad name", false)]
    [Arguments("a;b", "a;b", false)]
    public async Task RefreshCookieNameIsCheckedAndEmptyFallsBack(string configured, string effective, bool valid)
    {
        var options = new AuthOptions { RefreshCookieName = configured };

        await Assert.That(options.EffectiveRefreshCookieName).IsEqualTo(effective);
        await Assert.That(options.IsValid()).IsEqualTo(valid);
    }
}
