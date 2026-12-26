using Athlify.Api.Domain.Images;
using Athlify.Model.Bikes;
using Athlify.Model.Database;
using Athlify.Model.Images;
using Athlify.Model.Users;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Athlify.Api.Tests.Images;

[Category("#Unit")]
[Category("Domain")]
public sealed class ImageStoreSqliteTests
{
    [Test]
    public async Task ReplacingKeepsOneImageAndDeletingTheBikeCascades()
    {
        await using var factory = new SqliteWebApplicationFactory();
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var (user, bike) = await AddBikeAsync(db);
        var request = new DefaultHttpContext();
        request.Request.Headers[TestCurrentUser.Header] = user.Id.ToString();
        factory.Services.GetRequiredService<IHttpContextAccessor>().HttpContext = request;
        var store = factory.Services.GetRequiredService<ImageStore>();
        var owner = new ImageOwner(ImageOwnerKind.Bike, bike.Id);
        var variants = new Dictionary<ImageSize, byte[]> { [ImageSize.Px600] = [1] };

        await store.ReplaceAsync(db, owner, variants, CancellationToken.None);
        db.ChangeTracker.Clear();
        await store.ReplaceAsync(db, owner, variants, CancellationToken.None);
        var images = await db.Images.CountAsync();
        db.ChangeTracker.Clear();
        await db.Bikes.Where(row => row.Id == owner.Id).ExecuteDeleteAsync();

        await Assert.That(images).IsEqualTo(1);
        await Assert.That(await db.ImageVariants.CountAsync()).IsEqualTo(0);
    }

    [Test]
    public async Task AnImageWithoutAnOwnerIsRefused()
    {
        await using var factory = new SqliteWebApplicationFactory();
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
        var (user, _) = await AddBikeAsync(db);

        db.Images.Add(new Image { UserId = user.Id });

        await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
    }

    private async Task<(User User, Bike Bike)> AddBikeAsync(AthlifyDbContext db)
    {
        var user = new User { Username = "luca@example.com", FirstName = "Luca", LastName = "Meier" };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        var bike = new Bike { UserId = user.Id, Brand = "Canyon", Model = "Road" };
        db.Bikes.Add(bike);
        await db.SaveChangesAsync();
        return (user, bike);
    }
}
