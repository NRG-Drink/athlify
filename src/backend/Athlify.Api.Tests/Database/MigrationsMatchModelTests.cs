using Athlify.Model.Bikes;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Athlify.Api.Tests.Database;

/// <summary>Compares the EF model with the migrations, offline.</summary>
[Category("#Unit")]
[Category("Platform")]
public class MigrationsMatchModelTests
{
    [Test]
    public async Task TheMigrationsCoverEveryChangeOfTheModel()
    {
        await using var db = CreateContext();

        await Assert.That(db.Database.HasPendingModelChanges()).IsFalse();
    }

    [Test]
    public async Task TheBikePhotoMigrationIsPartOfTheMigrations()
    {
        await using var db = CreateContext();

        await Assert.That(db.Database.GetMigrations()).Contains("20261130155422_AddVehiclePhoto");
    }

    [Test]
    [Arguments(typeof(Bike))]
    [Arguments(typeof(Gadget))]
    public async Task ThePriceColumnHasTheDeclaredPrecisionInTheModelAndInTheMigrations(Type equipment)
    {
        await using var db = CreateContext();
        var migrations = db.GetService<IMigrationsAssembly>();

        var modelPrice = db.Model.FindEntityType(equipment)!.FindProperty(nameof(Bike.Price))!;
        var migratedPrice = migrations.ModelSnapshot!.Model.FindEntityType(equipment)!.FindProperty(nameof(Bike.Price))!;

        await Assert.That(modelPrice.GetPrecision()).IsEqualTo(Athlify.Model.Common.Equipment.PricePrecision);
        await Assert.That(modelPrice.GetScale()).IsEqualTo(Athlify.Model.Common.Equipment.PriceScale);
        await Assert.That(migratedPrice.GetPrecision()).IsEqualTo(Athlify.Model.Common.Equipment.PricePrecision);
        await Assert.That(migratedPrice.GetScale()).IsEqualTo(Athlify.Model.Common.Equipment.PriceScale);
    }

    private static AthlifyDbContext CreateContext()
        => new(
            new DbContextOptionsBuilder<AthlifyDbContext>().UseNpgsql("Host=unused").Options,
            new NobodyIsSignedIn());
}
