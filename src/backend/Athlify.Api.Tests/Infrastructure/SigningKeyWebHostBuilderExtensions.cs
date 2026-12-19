using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;

namespace Athlify.Api.Tests.Infrastructure;

public static class SigningKeyWebHostBuilderExtensions
{
    public static IWebHostBuilder UseSigningKey(this IWebHostBuilder builder, string signingKey)
        => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["Jwt:SigningKey"] = signingKey }));
}
