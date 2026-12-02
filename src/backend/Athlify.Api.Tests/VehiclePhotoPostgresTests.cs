using Athlify.Api.Database;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SkiaSharp;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

public class VehiclePhotoPostgresTests
{
    [Test]
    public async Task MigrationAppliesAndPhotoBytesRoundTripOnPostgreSql()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var appliedMigrations = await db.Database.GetAppliedMigrationsAsync();
        await Assert.That(appliedMigrations).Contains("20261130155422_AddVehiclePhoto");

        using var client = await factory.CreateClientForNewUserAsync("photo-owner@example.com");
        var vehicle = await CreateVehicleAsync(client);
        var uid = vehicle.GetProperty("uid").GetGuid();
        var photo = CreatePng();
        using var content = new ByteArrayContent(photo);
        content.Headers.ContentType = new("image/png");

        using var upload = await client.PutAsync($"/api/vehicles/{uid:D}/photo", content);
        using var response = await client.GetAsync($"/api/vehicles/{uid:D}/photo");

        await Assert.That(upload.IsSuccessStatusCode).IsTrue();
        await Assert.That(response.IsSuccessStatusCode).IsTrue();
        await Assert.That((await response.Content.ReadAsByteArrayAsync()).SequenceEqual(photo)).IsTrue();
    }

    private static byte[] CreatePng()
    {
        using var bitmap = new SKBitmap(1, 1);
        bitmap.Erase(SKColors.Cyan);
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(SKEncodedImageFormat.Png, 100);
        return data.ToArray();
    }
}
