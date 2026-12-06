using Athlify.Api.Database;
using Athlify.Api.Domain.Common;
using Athlify.Api.Domain.Gadgets;
using Athlify.Api.Domain.Vehicles;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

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
    public async Task TheVehiclePhotoMigrationIsPartOfTheMigrations()
    {
        await using var db = CreateContext();

        await Assert.That(db.Database.GetMigrations()).Contains("20261130155422_AddVehiclePhoto");
    }

    [Test]
    [Arguments(typeof(Vehicle))]
    [Arguments(typeof(Gadget))]
    public async Task ThePriceColumnHasTheDeclaredPrecisionInTheModelAndInTheMigrations(Type equipment)
    {
        await using var db = CreateContext();
        var snapshot = ((IInfrastructure<IServiceProvider>)db.Database).Instance
            .GetService(typeof(IMigrationsAssembly)) as IMigrationsAssembly;

        var modelPrice = db.Model.FindEntityType(equipment)!.FindProperty(nameof(Vehicle.Price))!;
        var migratedPrice = snapshot!.ModelSnapshot!.Model.FindEntityType(equipment)!.FindProperty(nameof(Vehicle.Price))!;

        await Assert.That(modelPrice.GetPrecision()).IsEqualTo(EquipmentValidation.PricePrecision);
        await Assert.That(modelPrice.GetScale()).IsEqualTo(EquipmentValidation.PriceScale);
        await Assert.That(migratedPrice.GetPrecision()).IsEqualTo(EquipmentValidation.PricePrecision);
        await Assert.That(migratedPrice.GetScale()).IsEqualTo(EquipmentValidation.PriceScale);
    }

    private static AthlifyDbContext CreateContext() => new(
        new DbContextOptionsBuilder<AthlifyDbContext>().UseNpgsql("Host=unused").Options,
        new NobodyIsSignedIn());
}
