using Microsoft.AspNetCore.ResponseCompression;
using System.IO.Compression;

namespace Athlify.Api.Hosting;

public static class ResponseCompressionExtensions
{
    /// <summary>Cookie-authenticated responses that carry tokens stay uncompressed against BREACH.</summary>
    private const string UncompressedPathPrefix = "/auth";

    /// <summary>Types the app serves that the framework does not compress by default.</summary>
    private static readonly string[] AdditionalMimeTypes =
        ["application/graphql-response+json", "application/manifest+json", "image/svg+xml"];

    public static IServiceCollection AddAthlifyResponseCompression(this IServiceCollection services)
        => services
            .AddResponseCompression(options =>
            {
                options.EnableForHttps = true;
                options.MimeTypes = ResponseCompressionDefaults.MimeTypes.Concat(AdditionalMimeTypes);
            })
            .Configure<BrotliCompressionProviderOptions>(options => options.Level = CompressionLevel.Optimal)
            .Configure<GzipCompressionProviderOptions>(options => options.Level = CompressionLevel.Optimal);

    public static WebApplication UseAthlifyResponseCompression(this WebApplication app)
    {
        app.UseWhen(
            context => !context.Request.Path.StartsWithSegments(UncompressedPathPrefix),
            branch => branch.UseResponseCompression());
        return app;
    }
}
