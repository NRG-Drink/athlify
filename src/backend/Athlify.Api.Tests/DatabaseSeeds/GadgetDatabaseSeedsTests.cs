using Athlify.Api.Domain.Gadgets;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class GadgetSeeds(DatabaseSeedsFixture database)
{
    private static readonly string[] Brands = ["Garmin", "Wahoo", "Giro", "KMC", "Continental"];
    private static readonly string[] Models = ["Computer", "Heart-rate sensor", "Helmet", "Chain", "Tyres"];

    [Test, Explicit]
    [Arguments(20261126, 5)]
    public async Task InsertsRandomGadgets(int seed, int numberOfGadgets)
    {
        if (numberOfGadgets < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(numberOfGadgets), "At least one gadget must be inserted.");
        }

        var tags = await new GarageTagSeeder(database).GetOrCreateTagsAsync();
        var vehicles = await database.Context.Vehicles.ToListAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var gadgetFaker = new Faker<Gadget>()
            .UseSeed(seed)
            .RuleFor(gadget => gadget.UserId, _ => database.OwnerUserId)
            .RuleFor(gadget => gadget.Brand, faker => faker.PickRandom(Brands))
            .RuleFor(gadget => gadget.Model, faker => faker.PickRandom(Models))
            .RuleFor(gadget => gadget.Nickname, faker => faker.Random.Bool(0.3f) ? faker.Name.FirstName() : null)
            .RuleFor(
                gadget => gadget.PurchaseDate,
                faker => faker.Random.Bool(0.85f) ? faker.Date.BetweenDateOnly(today.AddYears(-4), today) : null)
            .RuleFor(gadget => gadget.Description, faker => faker.Lorem.Sentence(4))
            .RuleFor(gadget => gadget.Price, faker => Math.Round(faker.Random.Decimal(20, 500), 2))
            .RuleFor(gadget => gadget.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 2)).ToList())
            .RuleFor(
                gadget => gadget.Vehicles,
                faker => vehicles.Count == 0
                    ? []
                    : faker.PickRandom(vehicles, Math.Min(faker.Random.Int(1, 2), vehicles.Count)).ToList());
        var gadgets = gadgetFaker.Generate(numberOfGadgets);

        database.Context.Gadgets.AddRange(gadgets);
        await database.Context.SaveChangesAsync();

        var gadgetIds = gadgets.Select(gadget => gadget.Id).ToArray();

        await Assert.That(await database.Context.Gadgets.CountAsync(gadget => gadgetIds.Contains(gadget.Id)))
            .IsEqualTo(numberOfGadgets);
    }

    [Test, Explicit]
    public async Task ClearsGadgets()
    {
        await database.Context.Gadgets.ExecuteDeleteAsync();

        await Assert.That(await database.Context.Gadgets.CountAsync()).IsEqualTo(0);
    }
}
