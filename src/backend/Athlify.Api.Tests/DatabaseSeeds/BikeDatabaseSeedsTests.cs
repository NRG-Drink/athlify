using Athlify.Api.Domain.Bikes;
using Bogus;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Api.Tests.DatabaseSeeds;

[Category("DatabaseSeed")]
[NotInParallel]
[ClassDataSource<DatabaseSeedsFixture>(Shared = SharedType.None)]
public class BikeSeeds(DatabaseSeedsFixture database)
{
    private static readonly string[] Brands = ["Canyon", "Specialized", "Gazelle", "Trek", "Scott"];
    private static readonly string[] Models = ["Ultimate", "Diverge", "Chamonix", "Domane", "Addict"];

    [Test, Explicit]
    [Arguments(20261126, 3)]
    public async Task InsertsRandomBikes(int seed, int numberOfBikes)
    {
        if (numberOfBikes < 2)
        {
            throw new ArgumentOutOfRangeException(nameof(numberOfBikes), "At least two bicycles must be inserted.");
        }

        var tags = await new GarageTagSeeder(database).GetOrCreateTagsAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var bikeFaker = new Faker<Bike>()
            .UseSeed(seed)
            .RuleFor(bike => bike.UserId, _ => database.OwnerUserId)
            .RuleFor(bike => bike.Brand, faker => faker.PickRandom(Brands))
            .RuleFor(bike => bike.Model, faker => faker.PickRandom(Models))
            .RuleFor(bike => bike.Nickname, faker => faker.Random.Bool(0.7f) ? faker.Name.FirstName() : null)
            .RuleFor(
                bike => bike.PurchaseDate,
                faker => faker.Random.Bool(0.85f)
                    ? faker.Date.BetweenDateOnly(today.AddYears(-8), today.AddYears(-1))
                    : null)
            .RuleFor(bike => bike.Description, faker => faker.Lorem.Sentence(4))
            .RuleFor(bike => bike.Price, faker => Math.Round(faker.Random.Decimal(500, 6000), 2))
            .RuleFor(bike => bike.Tags, faker => faker.PickRandom(tags, faker.Random.Int(1, 3)).ToList());
        var bikes = bikeFaker.Generate(numberOfBikes);
        bikes[^1].DeactivationDate = today.AddDays(-30);

        database.Context.Bikes.AddRange(bikes);
        await database.Context.SaveChangesAsync();

        var bikeIds = bikes.Select(bike => bike.Id).ToArray();
        var persistedBikes = await database.Context.Bikes
            .AsNoTracking()
            .Where(bike => bikeIds.Contains(bike.Id))
            .ToListAsync();

        await Assert.That(persistedBikes.Count).IsEqualTo(numberOfBikes);
        await Assert.That(persistedBikes.Count(bike => bike.DeactivationDate is not null)).IsEqualTo(1);
    }

    [Test, Explicit]
    public async Task ClearsBikes()
    {
        await database.Context.Bikes.ExecuteDeleteAsync();

        await Assert.That(await database.Context.Bikes.CountAsync()).IsEqualTo(0);
    }
}
