using Athlify.Api.Database;
using Athlify.Api.Domain.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using static Athlify.Api.Tests.DomainGraphQl;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>Equipment prices on PostgreSQL, where the <c>numeric</c> precision of the column is enforced.</summary>
public class EquipmentPostgresTests
{
    [Test]
    public async Task PriceBoundaryHoldsOnPostgreSql()
    {
        Skip.Unless(PostgresWebApplicationFactory.IsConfigured,
            $"Set {PostgresWebApplicationFactory.ConnectionVariable} to run the PostgreSQL tests.");
        await using var factory = new PostgresWebApplicationFactory();
        PriceColumn column;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AthlifyDbContext>();
            await db.Database.EnsureCreatedAsync();
            column = await db.Database.SqlQuery<PriceColumn>($"""
                SELECT numeric_precision AS "Precision", numeric_scale AS "Scale" FROM information_schema.columns
                WHERE table_name = 'Vehicles' AND column_name = 'Price'
                """).SingleAsync();
        }

        var client = await factory.CreateClientForNewUserAsync("luca@example.com");

        var largest = await CreateVehicleAsync(client, VehicleInput(price: EquipmentValidation.MaxPrice));
        var tooLarge = await PostAsync(client, CreateVehicleMutation, new
        {
            input = VehicleInput(price: EquipmentValidation.MaxPrice + 0.01m),
        });
        var stored = Nodes(await DataAsync(client, "query { vehicles { nodes { price } } }"), "vehicles");

        await Assert.That(column.Precision).IsEqualTo(EquipmentValidation.PricePrecision);
        await Assert.That(column.Scale).IsEqualTo(EquipmentValidation.PriceScale);
        await Assert.That(largest.GetProperty("price").GetDecimal()).IsEqualTo(EquipmentValidation.MaxPrice);
        await AssertValidationRuleAsync(tooLarge, "price", EquipmentValidation.PriceTooLargeRule);
        await Assert.That(stored.Select(v => v.GetProperty("price").GetDecimal())).IsEquivalentTo(
            new[] { EquipmentValidation.MaxPrice });
    }

    /// <summary>The declared type of the <c>Vehicles.Price</c> column.</summary>
    private sealed class PriceColumn
    {
        public int Precision { get; set; }
        public int Scale { get; set; }
    }
}
