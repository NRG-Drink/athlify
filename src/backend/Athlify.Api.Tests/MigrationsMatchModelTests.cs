using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Bikes;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;
using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Database;
using Athlify.Model.Gadgets;

namespace Athlify.Api.Tests;

/// <summary>
/// The migrations are the only schema of the real database, but the SQLite tests build theirs from the model.
/// These tests need no server: they compare the model with the migrations offline.
/// </summary>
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

        await Assert.That(modelPrice.GetPrecision()).IsEqualTo(Equipment.PricePrecision);
        await Assert.That(modelPrice.GetScale()).IsEqualTo(Equipment.PriceScale);
        await Assert.That(migratedPrice.GetPrecision()).IsEqualTo(Equipment.PricePrecision);
        await Assert.That(migratedPrice.GetScale()).IsEqualTo(Equipment.PriceScale);
    }

    private static AthlifyDbContext CreateContext() => new(
        new DbContextOptionsBuilder<AthlifyDbContext>().UseNpgsql("Host=unused").Options,
        new NobodyIsSignedIn());
}
