using Athlify.Api.Domain.Users;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Athlify.Model.Users;

namespace Athlify.Api.Domain.Auth;

public static class WebapplicationBuilderExtensions
{
    public static WebApplicationBuilder AddAuth(this WebApplicationBuilder builder)
    {
        var jwtConfigSection = builder.Configuration.GetRequiredSection(JwtOptions.SectionName);

        builder.Services
            .AddHttpContextAccessor()
            .AddAuthorization(e => ConfigureAuthorizationOptions(e, builder.Configuration))
            .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer();

        builder.Services
            .AddOptions<JwtOptions>()
            .Bind(jwtConfigSection)
            .ValidateOnStart();
        builder.Services
            .AddOptions<SignInLimitOptions>()
            .Bind(builder.Configuration.GetSection(SignInLimitOptions.SectionName))
            .Validate(
                limits => limits is { MaxFailuresPerAccount: > 0, MaxFailuresPerAddress: > 0, WindowMinutes: > 0 },
                "Every value in the SignInLimit section must be greater than 0.")
            .ValidateOnStart();
        builder.Services
            .AddOptions<AuthOptions>()
            .Bind(builder.Configuration.GetSection(AuthOptions.SectionName))
            .Validate(
                options => options.IsValid(),
                "Auth: RefreshCookieName may contain only letters, digits and the characters !#$%&'*+-.^_`|~.")
            .ValidateOnStart();
        builder.Services
            .AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtOptions>>((options, jwtOptions) => ConfigureJwtOptions(options, jwtOptions.Value));

        builder.Services
            .AddSingleton<IValidateOptions<JwtOptions>, JwtOptionsValidator>()
            .AddOptions<PasswordPolicyOptions>()
            .Bind(builder.Configuration.GetSection(PasswordPolicyOptions.SectionName))
            .Validate(
                policy => policy.MinLength >= 1 && policy.MaxLength >= policy.MinLength,
                "PasswordPolicy: MinLength must be at least 1 and not exceed MaxLength.")
            .ValidateOnStart();
        builder.Services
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
            .AddSetup();

        return builder;
    }

    private static void ConfigureAuthorizationOptions(
        Microsoft.AspNetCore.Authorization.AuthorizationOptions options,
        ConfigurationManager config)
    {
        options.AddPolicy("Admin", policy => policy.RequireRole(nameof(UserRole.Admin)));
        options.AddPolicy("User", policy => policy.RequireRole(nameof(UserRole.User)));
    }

    private static void ConfigureJwtOptions(JwtBearerOptions options, JwtOptions jwtOptions)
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
