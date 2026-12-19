using Athlify.Api.Domain.Auth;
using Athlify.Model.Database;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.AuthEndpoints.PasswordChange;

public class PasswordChangeRaceTestFactory : AuthApiFactory
{
    public override string ContentRootPath => Path.Combine(RootPath, "PasswordChange");

    protected override Action<AthlifyDbContext> SeedDbFunc { get; set; } = db =>
    {
        AddTestUser(db, "reset", "old-secret");
        AddTestUser(db, "changing", "old-secret");
        AddTestUser(db, "upgraded", "old-secret");
    };

    /// <summary>Runs once, right after the next password verification and before the login goes on.</summary>
    public Action? AfterNextVerification { get; set; }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureServices(services => services.AddSingleton<IHashService>(provider =>
            new InterruptibleHashService(new HashService(provider.GetRequiredService<IPasswordHasher<User>>()), this)));
    }

    private sealed class InterruptibleHashService(IHashService inner, PasswordChangeRaceTestFactory factory) : IHashService
    {
        public string HashPassword(string password) => inner.HashPassword(password);

        public string HashToken(string token) => inner.HashToken(token);

        public PasswordVerificationResult VerifyPassword(string password, string? storedHash)
        {
            var result = inner.VerifyPassword(password, storedHash);
            var interruption = factory.AfterNextVerification;
            factory.AfterNextVerification = null;
            interruption?.Invoke();
            return result;
        }
    }
}
