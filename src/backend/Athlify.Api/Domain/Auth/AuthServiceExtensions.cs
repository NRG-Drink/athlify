using Athlify.Model.Users;
using Microsoft.AspNetCore.Authentication.JwtBearer;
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
            .AddAuthorization()
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer()
            .AddJwtBearer(CookieService.ImageScheme);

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
            .Validate(
                policy => policy.MaxLength >= policy.MinLength,
                "PasswordPolicy: MinLength must not exceed MaxLength.")
            .ValidateOnStart();
        services
            .AddOptions<AuthOptions>()
            .BindConfiguration(AuthOptions.SectionName)
            .Validate(
                options => options.IsValid(),
                "Auth: RefreshCookieName may contain only letters, digits and the characters !#$%&'*+-.^_`|~.")
            .ValidateOnStart();
        services
            .AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtOptions>>((options, jwtOptions) => ConfigureJwtBearer(options, jwtOptions.Value));
        services
            .AddOptions<JwtBearerOptions>(CookieService.ImageScheme)
            .Configure<IOptions<JwtOptions>, IOptions<AuthOptions>>(
                (options, jwtOptions, authOptions) => ConfigureImageCookie(options, jwtOptions.Value, authOptions));

        services
            .AddSingleton<IValidateOptions<JwtOptions>, JwtOptionsValidator>()
            .AddSingleton<PasswordPolicy>()
            .AddScoped<TokenService>()
            .AddScoped<CookieService>()
            .Configure<PasswordHasherOptions>(options => options.IterationCount = HashService.PasswordIterationCount)
            .AddSingleton<IPasswordHasher<User>, PasswordHasher<User>>()
            .AddSingleton<IHashService, HashService>()
            .AddSingleton<IpService>()
            .AddSingleton<SignInLimiter>()
            .AddScoped<PasswordUpgrade>()
            .AddScoped<PasswordChangeCommit>()
            .AddScoped<ICurrentUser, CurrentUserFromHttpContext>()
            .AddSingleton<SetupState>()
            .AddSingleton<FirstAdminCreator>()
            .AddSingleton<SessionEndpoints>()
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
        var session = services.GetRequiredService<SessionEndpoints>();
        var setup = services.GetRequiredService<SetupEndpoints>();

        builder.MapPost("/login", session.LoginAsync).AllowAnonymous();
        builder.MapPost("/refresh", session.RefreshAsync).AllowAnonymous();
        builder.MapPost("/logout", session.LogoutAsync).AllowAnonymous();
        builder.MapGet("/setup/status", setup.GetStatusAsync).AllowAnonymous();
        builder.MapPost("/setup", setup.SetupAsync).AllowAnonymous();
        return builder;
    }

    private static void ConfigureImageCookie(
        JwtBearerOptions options,
        JwtOptions jwtOptions,
        IOptions<AuthOptions> authOptions)
    {
        ConfigureJwtBearer(options, jwtOptions);
        options.TokenValidationParameters.ValidAudience = jwtOptions.ImageAudience;
        var cookieName = new CookieService(authOptions).ImageCookieName;
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                context.Token = context.Request.Cookies[cookieName];
                return Task.CompletedTask;
            },
        };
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
