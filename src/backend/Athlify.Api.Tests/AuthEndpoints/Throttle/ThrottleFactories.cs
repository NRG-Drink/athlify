using System.Net;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Athlify.Api.Tests.AuthEndpoints.Throttle;

/// <summary>Two users, a clock that only the test moves and a client address taken from <see cref="AddressHeader"/>.</summary>
public class ThrottleFactory : AuthApiFactory
{
    public const string AddressHeader = "X-Test-Address";

    /// <summary>Makes guesses at unknown user names cheap; the seeded users keep the full cost.</summary>
    private const int UnknownUserIterationCount = 1_000;

    public FixedTimeProvider Clock { get; } = new(new DateTimeOffset(2026, 6, 30, 12, 0, 0, TimeSpan.Zero));

    public override string ContentRootPath => Path.Combine(RootPath, "Misc");

    protected override Action<AthlifyDbContext> SeedDbFunc { get; set; } = db =>
    {
        AddTestUser(db);
        AddTestUser(db, "other", "other", UserRole.User);
    };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureServices(services =>
        {
            services.Configure<PasswordHasherOptions>(options => options.IterationCount = UnknownUserIterationCount);
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(Clock);
            services.Insert(0, ServiceDescriptor.Singleton<IStartupFilter>(new OutermostClientAddressFilter()));
        });
    }

    private sealed class OutermostClientAddressFilter : IStartupFilter
    {
        public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
        {
            app.Use((context, following) =>
            {
                if (context.Request.Headers.TryGetValue(AddressHeader, out var address))
                {
                    context.Connection.RemoteIpAddress = IPAddress.Parse(address.ToString());
                }

                return following(context);
            });
            next(app);
        };
    }
}

/// <summary>An installation behind a reverse proxy, with forwarded headers switched on.</summary>
public sealed class ProxiedThrottleFactory : ThrottleFactory
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("FORWARDEDHEADERS_ENABLED", "true");
    }
}
