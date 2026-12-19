using Athlify.Model.Users;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.Text;

namespace Athlify.Api.Domain.Auth;

public static class AuthServiceExtensions
{
    public static IServiceCollection AddAuth(this IServiceCollection services)
    {
        services
            .AddHttpContextAccessor()
            .AddAuthorization(ConfigureAuthorization)
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer();

        services
            .AddOptions<JwtOptions>()
            .BindConfiguration(JwtOptions.SectionName)
            .ValidateOnStart();
        services
            .AddOptions<SignInLimitOptions>()
            .BindConfiguration(SignInLimitOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services
            .AddOptions<PasswordPolicyOptions>()
            .BindConfiguration(PasswordPolicyOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();
        services
            .AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtOptions>>((options, jwtOptions) => ConfigureJwtBearer(options, jwtOptions.Value));

        services
            .AddSingleton<IValidateOptions<JwtOptions>, JwtOptionsValidator>()
            .AddSingleton<PasswordPolicy>()
            .AddScoped<ITokenService, TokenService>()
            .AddScoped<ICookieService, CookieService>()
            .Configure<PasswordHasherOptions>(options => options.IterationCount = HashService.PasswordIterationCount)
            .AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>()
            .AddSingleton<IHashService, HashService>()
            .AddSingleton<IIpService, IpService>()
            .AddSingleton<SignInLimiter>()
            .AddScoped<PasswordUpgrade>()
            .AddScoped<PasswordChangeCommit>()
            .AddScoped<ICurrentUser, CurrentUserFromHttpContext>()
            .AddSingleton<SetupState>()
            .AddSingleton<FirstAdminCreator>()
            .AddSingleton<LoginEndpoints>()
            .AddSingleton<RefreshEndpoints>()
            .AddSingleton<LogoutEndpoints>()
            .AddSingleton<SetupEndpoints>();

        return services;
    }

    public static WebApplication UseAuth(this WebApplication app)
    {
        app.UseAuthentication();
        app.UseAuthorization();
        app.MapGroup("/auth").MapAuthEndpoints();
        return app;
    }

    private static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder builder)
    {
        var services = builder.ServiceProvider;
        var login = services.GetRequiredService<LoginEndpoints>();
        var refresh = services.GetRequiredService<RefreshEndpoints>();
        var logout = services.GetRequiredService<LogoutEndpoints>();
        var setup = services.GetRequiredService<SetupEndpoints>();

        builder.MapPost("/login", login.HandleLogin).AllowAnonymous();
        builder.MapPost("/refresh", refresh.HandleRefresh).AllowAnonymous();
        builder.MapPost("/logout", logout.HandleLogout).AllowAnonymous();
        builder.MapGet("/setup/status", setup.HandleStatus).AllowAnonymous();
        builder.MapPost("/setup", setup.HandleSetup).AllowAnonymous();
        return builder;
    }

    private static void ConfigureAuthorization(AuthorizationOptions options)
    {
        options.AddPolicy("Admin", policy => policy.RequireRole(nameof(UserRole.Admin)));
        options.AddPolicy("User", policy => policy.RequireRole(nameof(UserRole.User)));
    }

    private static void ConfigureJwtBearer(JwtBearerOptions options, JwtOptions jwtOptions)
    {
        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.SigningKey));

        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidAudience = jwtOptions.Audience,
            ValidateAudience = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = securityKey,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(jwtOptions.ClockSkewSeconds),
        };
    }
}
