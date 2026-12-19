using TUnit.Core.Interfaces;

namespace Athlify.Api.Tests.AuthEndpoints;

public class AuthApiTestFixture<T> : IAsyncInitializer, IAsyncDisposable, ITestFixture<T> where T : AuthApiFactory, new()
{
    public T Factory { get; } = new();
    public HttpClient Client { get; private set; } = null!;

    public Task InitializeAsync()
    {
        Client = Factory.CreateClient();
        return Task.CompletedTask;
    }

    public ValueTask DisposeAsync()
    {
        Client.Dispose();
        Factory.Dispose();
        return ValueTask.CompletedTask;
    }
}
