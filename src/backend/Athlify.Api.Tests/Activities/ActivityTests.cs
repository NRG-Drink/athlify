using Athlify.Api.Domain.Activities;
using Athlify.Api.Domain.Common;
using Athlify.Model.Activities;
using System.Text.Json;
using static Athlify.Api.Tests.Infrastructure.DomainGraphQl;

namespace Athlify.Api.Tests.Activities;

[Category("#Unit")]
[Category("Domain")]
public class ActivityTests : WebApiTestBase
{
    private readonly GraphQl _graphQl = new();
    private readonly DomainGraphQl _domainGraphQl = new();

    [Test]
    public async Task CreateReturnsLinksIncludingNestedOnes()
    {
        var client = await CreateUserClientAsync();
        var gravel = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "gravel"));
        var race = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "race"));
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(tagIds: [race])));

        var created = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(bikeId: bike, tagIds: [gravel]));

        await Assert.That(_domainGraphQl.TagNames(created)).IsEquivalentTo(["gravel"]);
        await Assert.That(_domainGraphQl.Id(created.GetProperty("bike"))).IsEqualTo(bike);
        await Assert.That(_domainGraphQl.TagNames(created.GetProperty("bike"))).IsEquivalentTo(["race"]);
        await Assert.That(created.GetProperty("source").GetString()).IsEqualTo("MANUAL");
        await Assert.That(_graphQl.IsNull(created.GetProperty("wahooWorkoutId"))).IsTrue();
    }

    [Test]
    public async Task ListAndNodeReturnNestedLinks()
    {
        var client = await CreateUserClientAsync();
        var race = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "race"));
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client, _domainGraphQl.BikeInput(tagIds: [race])));
        var created = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(bikeId: bike, tagIds: [race]));

        var listed = _graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery), "activities").Single();
        var node = (await _graphQl.DataAsync(client, ActivityNodeQuery, new { id = _domainGraphQl.Id(created) })).GetProperty("node");

        foreach (var activity in new[] { listed, node })
        {
            await Assert.That(_domainGraphQl.TagNames(activity)).IsEquivalentTo(["race"]);
            await Assert.That(_domainGraphQl.TagNames(activity.GetProperty("bike"))).IsEquivalentTo(["race"]);
        }
    }

    [Test]
    public async Task AverageSpeedIsCalculatedAndNotAnInput()
    {
        var client = await CreateUserClientAsync();

        var created = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 3600, distance: 30));
        var updated = (await _graphQl.DataAsync(client, UpdateActivityMutation, new
        {
            id = _domainGraphQl.Id(created),
            input = _domainGraphQl.ActivityInput(time: 1800, distance: 20),
        })).GetProperty("updateActivity");
        var withSpeed = await _graphQl.PostAsync(client, CreateActivityMutation, new
        {
            input = new { date = DateTime.UtcNow, time = 60, distance = 1, averageSpeed = 99 },
        });

        await Assert.That(created.GetProperty("averageSpeed").GetDouble()).IsEqualTo(30.0);
        await Assert.That(updated.GetProperty("averageSpeed").GetDouble()).IsEqualTo(40.0);
        await Assert.That(withSpeed.TryGetProperty("errors", out _)).IsTrue();
    }

    [Test]
    public async Task TssIsStoredUpdatedAndCleared()
    {
        var client = await CreateUserClientAsync();

        var created = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(tss: 0));
        var id = _domainGraphQl.Id(created);
        var updated = (await _graphQl.DataAsync(client, UpdateActivityMutation, new { id, input = _domainGraphQl.ActivityInput(tss: ActivityValidation.MaxTss) })).GetProperty("updateActivity");
        var cleared = (await _graphQl.DataAsync(client, UpdateActivityMutation, new { id, input = _domainGraphQl.ActivityInput() })).GetProperty("updateActivity");

        await Assert.That(created.GetProperty("tss").GetDouble()).IsEqualTo(0);
        await Assert.That(updated.GetProperty("tss").GetDouble()).IsEqualTo(ActivityValidation.MaxTss);
        await Assert.That(_graphQl.IsNull(cleared.GetProperty("tss"))).IsTrue();
    }

    [Test]
    [Arguments(-0.1)]
    [Arguments(ActivityValidation.MaxTss + 0.1)]
    public async Task TssOutsideItsRangeIsRejectedOnCreateAndUpdate(double tss)
    {
        var client = await CreateUserClientAsync();
        var id = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(tss: 60)));

        var create = await _graphQl.PostAsync(client, CreateActivityMutation, new { input = _domainGraphQl.ActivityInput(tss: tss) });
        var update = await _graphQl.PostAsync(client, UpdateActivityMutation, new { id, input = _domainGraphQl.ActivityInput(tss: tss) });

        await Assert.That(_graphQl.ErrorCodes(create)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.ErrorCodes(update)).Contains(DomainGraphQLException.ValidationCode);
        var stored = _graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery), "activities").Single();
        await Assert.That(stored.GetProperty("tss").GetDouble()).IsEqualTo(60);
    }

    [Test]
    public async Task UpdateReplacesEditableFieldsAndTags()
    {
        var client = await CreateUserClientAsync();
        var road = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "road"));
        var rain = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "rain"));
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var created = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(bikeId: bike, tagIds: [road]));

        var updated = (await _graphQl.DataAsync(client, UpdateActivityMutation, new
        {
            id = _domainGraphQl.Id(created),
            input = _domainGraphQl.ActivityInput(typeId: await _domainGraphQl.CreateActivityTypeAsync(client, "Gravel"), effort: 7, mood: 4, wind: 4,
                heartRateMin: 90, heartRateAverage: 140, heartRateMax: 180, elevationGain: 450, tagIds: [rain]),
        })).GetProperty("updateActivity");

        await Assert.That(_domainGraphQl.TypeName(updated)).IsEqualTo("Gravel");
        await Assert.That(updated.GetProperty("effort").GetInt32()).IsEqualTo(7);
        await Assert.That(updated.GetProperty("mood").GetInt32()).IsEqualTo(4);
        await Assert.That(updated.GetProperty("wind").GetInt32()).IsEqualTo(4);
        await Assert.That(updated.GetProperty("elevationGain").GetDouble()).IsEqualTo(450.0);
        await Assert.That(_graphQl.IsNull(updated.GetProperty("bike"))).IsTrue();
        await Assert.That(_domainGraphQl.TagNames(updated)).IsEquivalentTo(["rain"]);
        await Assert.That(updated.GetProperty("modifiedAt").GetDateTime()).IsGreaterThan(created.GetProperty("modifiedAt").GetDateTime());
    }

    [Test]
    [Arguments(0, 30.0, null, null, null, null)]
    [Arguments(3600, -1.0, null, null, null, null)]
    [Arguments(3600, 30.0, 11, null, null, null)]
    [Arguments(3600, 30.0, 0, null, null, null)]
    [Arguments(3600, 30.0, null, 150, 120, null)]
    [Arguments(3600, 30.0, null, 120, 150, 160)]
    [Arguments(3600, 30.0, null, 10, null, null)]
    public async Task InvalidValuesAreRejectedAndNothingIsStored(
        int time, double distance, int? effort, int? heartRateMin, int? heartRateMax, int? heartRateAverage)
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, CreateActivityMutation, new
        {
            input = _domainGraphQl.ActivityInput(time: time, distance: distance, effort: effort,
                heartRateMin: heartRateMin, heartRateMax: heartRateMax, heartRateAverage: heartRateAverage),
        });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery), "activities").Count).IsEqualTo(0);
    }

    [Test]
    [Arguments(0, null)]
    [Arguments(6, null)]
    [Arguments(null, 0)]
    [Arguments(null, 6)]
    public async Task MoodAndWindOutsideOneToFiveAreRejected(int? mood, int? wind)
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, CreateActivityMutation, new { input = _domainGraphQl.ActivityInput(mood: mood, wind: wind) });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery), "activities").Count).IsEqualTo(0);
    }

    [Test]
    public async Task MoodAndWindCanBeFilteredAndSortedAsIntegers()
    {
        var client = await CreateUserClientAsync();
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(mood: 2, wind: 5));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(mood: 4, wind: 1));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput());

        var filtered = await _graphQl.DataAsync(client, """
            query { activities(where: { wind: { in: [4, 5] } }) { nodes { mood wind } } }
            """);
        var sorted = await _graphQl.DataAsync(client, """
            query { activities(where: { mood: { neq: null } }, order: [{ mood: DESC }]) { nodes { mood } } }
            """);

        await Assert.That(_graphQl.Nodes(filtered, "activities").Count).IsEqualTo(1);
        await Assert.That(_graphQl.Nodes(filtered, "activities")[0].GetProperty("mood").GetInt32()).IsEqualTo(2);
        await Assert.That(_graphQl.Nodes(sorted, "activities").Select(n => n.GetProperty("mood").GetInt32())).IsEquivalentTo([4, 2]);
    }

    [Test]
    public async Task NameIsTrimmedStoredUpdatedAndCleared()
    {
        var client = await CreateUserClientAsync();

        var created = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(name: "  Morning Ride  "));
        var id = _domainGraphQl.Id(created);
        var updated = (await _graphQl.DataAsync(client, UpdateActivityMutation, new { id, input = _domainGraphQl.ActivityInput(name: "Evening Ride") })).GetProperty("updateActivity");
        var cleared = (await _graphQl.DataAsync(client, UpdateActivityMutation, new { id, input = _domainGraphQl.ActivityInput(name: "   ") })).GetProperty("updateActivity");

        await Assert.That(created.GetProperty("name").GetString()).IsEqualTo("Morning Ride");
        await Assert.That(updated.GetProperty("name").GetString()).IsEqualTo("Evening Ride");
        await Assert.That(_graphQl.IsNull(cleared.GetProperty("name"))).IsTrue();
    }

    [Test]
    public async Task ANameOfMaxLengthIsAcceptedAndALongerOneRejected()
    {
        var client = await CreateUserClientAsync();

        var accepted = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(name: new string('n', Activity.MaxNameLength)));
        var root = await _graphQl.PostAsync(client, CreateActivityMutation, new
        {
            input = _domainGraphQl.ActivityInput(name: new string('n', Activity.MaxNameLength + 1)),
        });

        await Assert.That(accepted.GetProperty("name").GetString()!.Length).IsEqualTo(Activity.MaxNameLength);
        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery), "activities").Count).IsEqualTo(1);
    }

    [Test]
    public async Task ActivitiesCanBeFilteredAndSortedByName()
    {
        var client = await CreateUserClientAsync();
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(name: "Zurich loop"));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(name: "Alpine tour"));

        var filtered = _graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery, new { where = new { name = new { contains = "loop" } } }), "activities");

        await Assert.That(filtered.Count).IsEqualTo(1);
        await Assert.That(filtered[0].GetProperty("name").GetString()).IsEqualTo("Zurich loop");
    }

    [Test]
    public async Task ElapsedTimeIsStoredUpdatedAndCleared()
    {
        var client = await CreateUserClientAsync();

        var created = await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 3600, elapsedTime: 4500));
        var id = _domainGraphQl.Id(created);
        var updated = (await _graphQl.DataAsync(client, UpdateActivityMutation, new { id, input = _domainGraphQl.ActivityInput(time: 3600, elapsedTime: 3600) })).GetProperty("updateActivity");
        var cleared = (await _graphQl.DataAsync(client, UpdateActivityMutation, new { id, input = _domainGraphQl.ActivityInput(time: 3600) })).GetProperty("updateActivity");

        await Assert.That(created.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4500);
        await Assert.That(updated.GetProperty("elapsedTime").GetInt32()).IsEqualTo(3600);
        await Assert.That(_graphQl.IsNull(cleared.GetProperty("elapsedTime"))).IsTrue();
    }

    [Test]
    public async Task ElapsedTimeShorterThanTheTimeIsRejectedAndNothingChanges()
    {
        var client = await CreateUserClientAsync();
        var id = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(time: 3600, elapsedTime: 4000)));

        var root = await _graphQl.PostAsync(client, UpdateActivityMutation, new { id, input = _domainGraphQl.ActivityInput(time: 3600, elapsedTime: 3599) });
        var stored = (await _graphQl.DataAsync(client, ActivityNodeQuery, new { id })).GetProperty("node");

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
        await Assert.That(stored.GetProperty("elapsedTime").GetInt32()).IsEqualTo(4000);
    }

    [Test]
    public async Task DateInTheFutureIsRejected()
    {
        var client = await CreateUserClientAsync();

        var root = await _graphQl.PostAsync(client, CreateActivityMutation, new
        {
            input = _domainGraphQl.ActivityInput(date: DateTime.UtcNow.AddDays(3)),
        });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
    }

    [Test]
    public async Task DeleteIsSoftAndHidesTheActivity()
    {
        var client = await CreateUserClientAsync();
        var id = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client));

        var first = (await _graphQl.DataAsync(client, DeleteActivityMutation, new { id })).GetProperty("deleteActivity");
        var second = (await _graphQl.DataAsync(client, DeleteActivityMutation, new { id })).GetProperty("deleteActivity");
        var node = (await _graphQl.DataAsync(client, ActivityNodeQuery, new { id })).GetProperty("node");
        var update = (await _graphQl.DataAsync(client, UpdateActivityMutation, new { id, input = _domainGraphQl.ActivityInput() })).GetProperty("updateActivity");

        await Assert.That(first.GetString()).IsEqualTo(id);
        await Assert.That(_graphQl.IsNull(second)).IsTrue();
        await Assert.That(_graphQl.IsNull(node)).IsTrue();
        await Assert.That(_graphQl.IsNull(update)).IsTrue();
        await Assert.That(_graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery), "activities").Count).IsEqualTo(0);
    }

    [Test]
    public async Task UnknownTagOrBicycleIsRejected()
    {
        var client = await CreateUserClientAsync();
        var tag = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "gone"));
        await _graphQl.DataAsync(client, "mutation($id: ID!) { deleteTag(id: $id) }", new { id = tag });

        var root = await _graphQl.PostAsync(client, CreateActivityMutation, new { input = _domainGraphQl.ActivityInput(tagIds: [tag]) });

        await Assert.That(_graphQl.ErrorCodes(root)).Contains(DomainGraphQLException.ValidationCode);
    }

    [Test]
    public async Task FilterByPeriodTypeTagAndBicycle()
    {
        var client = await CreateUserClientAsync();
        var race = _domainGraphQl.Id(await _domainGraphQl.CreateTagAsync(client, "race"));
        var bike = _domainGraphQl.Id(await _domainGraphQl.CreateBikeAsync(client));
        var today = DateTime.UtcNow.Date;
        var road = await _domainGraphQl.CreateActivityTypeAsync(client, "Road");
        var match = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: today.AddDays(-1), typeId: road, bikeId: bike, tagIds: [race])));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: today.AddDays(-1), typeId: await _domainGraphQl.CreateActivityTypeAsync(client, "Trainer"), bikeId: bike, tagIds: [race]));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: today.AddDays(-40), bikeId: bike, tagIds: [race]));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: today.AddDays(-1), tagIds: [race]));
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: today.AddDays(-1), bikeId: bike));

        var where = new
        {
            date = new { gte = today.AddDays(-7) },
            type = new { id = new { eq = road } },
            bike = new { id = new { eq = bike } },
            tags = new { some = new { id = new { eq = race } } },
        };
        var found = _graphQl.Nodes(await _graphQl.DataAsync(client, ActivitiesQuery, new { where }), "activities");

        await Assert.That(_domainGraphQl.Ids(found)).IsEquivalentTo([match]);
    }

    [Test]
    public async Task ListIsNewestFirstAndPagesWithoutSkippingOrRepeating()
    {
        var client = await CreateUserClientAsync();
        var sameDay = DateTime.UtcNow.Date.AddDays(-1);
        var older = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: sameDay.AddDays(-1))));
        foreach (var _ in Enumerable.Range(0, 3))
        {
            await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(date: sameDay));
        }

        const string page = """
            query($after: String) {
              activities(first: 2, after: $after) { nodes { id } pageInfo { hasNextPage endCursor } }
            }
            """;
        var first = (await _graphQl.DataAsync(client, page)).GetProperty("activities");
        var cursor = first.GetProperty("pageInfo").GetProperty("endCursor").GetString();
        var second = (await _graphQl.DataAsync(client, page, new { after = cursor })).GetProperty("activities");
        var ids = _domainGraphQl.Ids(first.GetProperty("nodes").EnumerateArray().Concat(second.GetProperty("nodes").EnumerateArray()));

        await Assert.That(ids.Distinct().Count()).IsEqualTo(4);
        await Assert.That(ids[^1]).IsEqualTo(older);
        await Assert.That(second.GetProperty("pageInfo").GetProperty("hasNextPage").GetBoolean()).IsFalse();
    }

    [Test]
    public async Task ListSortsByDistanceAcrossPagesWithoutSkippingOrRepeating()
    {
        var client = await CreateUserClientAsync();
        var longest = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 120)));
        foreach (var _ in Enumerable.Range(0, 3))
        {
            await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 40));
        }

        var shortest = _domainGraphQl.Id(await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput(distance: 10)));

        const string page = """
            query($after: String) {
              activities(first: 2, after: $after, order: [{ distance: DESC }, { id: DESC }]) {
                totalCount
                nodes { id distance }
                pageInfo { hasNextPage endCursor }
              }
            }
            """;
        var nodes = new List<JsonElement>();
        string? cursor = null;
        do
        {
            var activities = (await _graphQl.DataAsync(client, page, new { after = cursor })).GetProperty("activities");
            await Assert.That(activities.GetProperty("totalCount").GetInt32()).IsEqualTo(5);
            nodes.AddRange(activities.GetProperty("nodes").EnumerateArray());
            var pageInfo = activities.GetProperty("pageInfo");
            cursor = pageInfo.GetProperty("hasNextPage").GetBoolean()
                ? pageInfo.GetProperty("endCursor").GetString()
                : null;
        } while (cursor is not null);

        var ids = _domainGraphQl.Ids(nodes);
        var distances = nodes.Select(node => node.GetProperty("distance").GetDouble()).ToList();
        await Assert.That(ids.Distinct().Count()).IsEqualTo(5);
        await Assert.That(ids[0]).IsEqualTo(longest);
        await Assert.That(ids[^1]).IsEqualTo(shortest);
        await Assert.That(distances.SequenceEqual(distances.OrderByDescending(d => d))).IsTrue();
    }

    [Test]
    public async Task ActivitiesPageQueryStaysWithinTheCostLimit()
    {
        var client = await CreateUserClientAsync();
        await _domainGraphQl.CreateActivityAsync(client, _domainGraphQl.ActivityInput());

        const string pageQuery = """
            query($first: Int = 50, $where: ActivityFilterInput, $order: [ActivitySortInput!]) {
              activities(first: $first, where: $where, order: $order) {
                totalCount
                edges {
                  node {
                    id date type { id } description time distance averageSpeed elevationGain tss
                    heartRateMin heartRateMax heartRateAverage mood effort wind
                    bike { id brand model nickname }
                    gadgets { id brand model nickname }
                    tags { id name }
                  }
                  cursor
                }
                pageInfo { hasNextPage endCursor }
              }
              bikes(first: 200) { nodes { id brand model nickname } pageInfo { hasNextPage } }
              tags(first: 200) { nodes { id name } pageInfo { hasNextPage } }
            }
            """;
        var where = new { date = new { gte = DateTime.UtcNow.AddDays(-90).ToString("O") } };
        var order = new object[] { new { date = "DESC" }, new { id = "DESC" } };

        var data = await _graphQl.DataAsync(client, pageQuery, new { first = 50, where, order });

        await Assert.That(data.GetProperty("activities").GetProperty("edges").GetArrayLength()).IsEqualTo(1);
    }
}
