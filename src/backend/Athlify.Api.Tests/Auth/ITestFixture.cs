namespace Athlify.Api.Tests.Auth;

public interface ITestFixture<T> where T : AuthApiFactory, new()
{
    HttpClient Client { get; }
    T Factory { get; }
}
