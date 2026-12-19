namespace Athlify.Api.Tests.AuthEndpoints;

public interface ITestFixture<T> where T : AuthApiFactory, new()
{
    HttpClient Client { get; }
    T Factory { get; }
}
