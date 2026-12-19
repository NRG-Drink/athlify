using System.Text.Json;
using Athlify.Model.Activities;
using Athlify.Model.Bikes;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>GraphQL documents and helpers for tags, bicycles and activities.</summary>
public static class DomainGraphQl
{
    public const string TagFields = "id name createdAt modifiedAt";

    public const string BikeFields = """
        id uid brand model nickname purchaseDate description deactivationDate price source
        tags { id name }
        """;

    public const string ActivityFields = """
        id date type { id name } name time elapsedTime distance averageSpeed elevationGain tss description
        heartRateMin heartRateMax heartRateAverage mood effort wind source wahooWorkoutId
        createdAt modifiedAt
        bike { id brand tags { id name } }
        gadgets { id model }
        tags { id name }
        """;

    public static async Task<string> CreateActivityTypeAsync(HttpClient client, string name) =>
        Id((await DataAsync(client,
            "mutation($input: ActivityTypeInput!) { createActivityType(activityType: $input) { id } }",
            new { input = new { name } })).GetProperty("createActivityType"));

    public static async Task<string> CreateEventTypeAsync(HttpClient client, string name) =>
        Id((await DataAsync(client,
            "mutation($input: EventTypeInput!) { createEventType(eventType: $input) { id } }",
            new { input = new { name } })).GetProperty("createEventType"));

    public static string? TypeName(JsonElement record) =>
        IsNull(record.GetProperty("type")) ? null : record.GetProperty("type").GetProperty("name").GetString();

    public static Dictionary<string, object?> With(object input, string field, object? value)
    {
        var fields = input.GetType().GetProperties().ToDictionary(p => p.Name, p => p.GetValue(input));
        fields[field] = value;
        return fields;
    }

    public static async Task<JsonElement> CreateTagAsync(HttpClient client, string name) =>
        (await DataAsync(client, $$"""
            mutation($input: TagInput!) { createTag(tag: $input) { {{TagFields}} } }
            """, new { input = new { name } })).GetProperty("createTag");

    public static object BikeInput(
        string brand = "Canyon",
        string model = "Ultimate",
        string? purchaseDate = null,
        string? deactivationDate = null,
        decimal? price = null,
        string[]? gadgetIds = null,
        params string[] tagIds) => new
        {
            brand,
            model,
            nickname = (string?)null,
            purchaseDate,
            description = (string?)null,
            deactivationDate,
            price,
            gadgetIds = gadgetIds ?? [],
            tagIds,
        };

    public static readonly string CreateBikeMutation = $$"""
        mutation($input: BikeInput!) { createBike(bike: $input) { {{BikeFields}} } }
        """;

    public static readonly string UpdateBikeMutation = $$"""
        mutation($id: ID!, $input: BikeInput!) { updateBike(id: $id, bike: $input) { {{BikeFields}} } }
        """;

    public const string DeleteBikeMutation = "mutation($id: ID!) { deleteBike(id: $id) }";

    public static async Task<JsonElement> CreateBikeAsync(HttpClient client, object? input = null) =>
        (await DataAsync(client, CreateBikeMutation, new { input = input ?? BikeInput() })).GetProperty("createBike");

    public static object ActivityInput(
        DateTime? date = null,
        string? typeId = null,
        int time = 3600,
        double distance = 30,
        double? elevationGain = null,
        int? heartRateMin = null,
        int? heartRateMax = null,
        int? heartRateAverage = null,
        int? effort = null,
        int? mood = null,
        int? wind = null,
        string? bikeId = null,
        string[]? gadgetIds = null,
        int? elapsedTime = null,
        string? name = null,
        double? tss = null,
        params string[] tagIds) => new
        {
            date = date ?? DateTime.UtcNow.AddHours(-2),
            typeId,
            time,
            elapsedTime,
            distance,
            elevationGain,
            tss,
            name,
            description = (string?)null,
            heartRateMin,
            heartRateMax,
            heartRateAverage,
            mood,
            effort,
            wind,
            bikeId,
            gadgetIds = gadgetIds ?? [],
            tagIds,
        };

    public static readonly string CreateActivityMutation = $$"""
        mutation($input: ActivityInput!) { createActivity(activity: $input) { {{ActivityFields}} } }
        """;

    public static readonly string UpdateActivityMutation = $$"""
        mutation($id: ID!, $input: ActivityInput!) { updateActivity(id: $id, activity: $input) { {{ActivityFields}} } }
        """;

    public const string DeleteActivityMutation = "mutation($id: ID!) { deleteActivity(id: $id) }";

    public static readonly string ActivitiesQuery = $$"""
        query($where: ActivityFilterInput) { activities(first: 200, where: $where) { nodes { {{ActivityFields}} } } }
        """;

    public static readonly string ActivityNodeQuery = $$"""
        query($id: ID!) { node(id: $id) { ... on Activity { {{ActivityFields}} } } }
        """;

    public static async Task<JsonElement> CreateActivityAsync(HttpClient client, object? input = null) =>
        (await DataAsync(client, CreateActivityMutation, new { input = input ?? ActivityInput() })).GetProperty("createActivity");

    /// <summary>A UTC time in June 2025, the month of the test rides.</summary>
    public static DateTime Day(int day, int hour = 8) => new(2025, 6, day, hour, 0, 0, DateTimeKind.Utc);

    public static async Task<string> RideAsync(
        HttpClient client, DateTime date, double distance, string? bikeId = null, params string[] gadgetIds) =>
        Id(await CreateActivityAsync(client, ActivityInput(date: date, distance: distance, bikeId: bikeId, gadgetIds: gadgetIds)));

    public static async Task<string> RideForAsync(
        HttpClient client, DateTime date, int time, string? bikeId = null, params string[] gadgetIds) =>
        Id(await CreateActivityAsync(client, ActivityInput(date: date, time: time, bikeId: bikeId, gadgetIds: gadgetIds)));

    public const string GadgetFields = """
        id uid brand model nickname purchaseDate description deactivationDate price source
        tags { id name } bikes { id model } maintenanceCycles { id name }
        """;

    public static object GadgetInput(
        string brand = "Garmin",
        string model = "Edge 840",
        decimal? price = null,
        string[]? bikeIds = null,
        string? nickname = null,
        string? purchaseDate = null,
        string? deactivationDate = null,
        params string[] tagIds) => new
        {
            brand,
            model,
            nickname,
            purchaseDate,
            description = (string?)null,
            deactivationDate,
            price,
            tagIds,
            bikeIds = bikeIds ?? [],
        };

    public static readonly string CreateGadgetMutation = $$"""
        mutation($input: GadgetInput!) { createGadget(gadget: $input) { {{GadgetFields}} } }
        """;

    public static readonly string UpdateGadgetMutation = $$"""
        mutation($id: ID!, $input: GadgetInput!) { updateGadget(id: $id, gadget: $input) { {{GadgetFields}} } }
        """;

    public const string DeleteGadgetMutation = "mutation($id: ID!) { deleteGadget(id: $id) }";

    public static async Task<JsonElement> CreateGadgetAsync(HttpClient client, object? input = null) =>
        (await DataAsync(client, CreateGadgetMutation, new { input = input ?? GadgetInput() })).GetProperty("createGadget");

    public const string CycleFields = "id name intervalDistance intervalDays lastServiceDate description bike { id } gadget { id }";

    public static object CycleInput(
        string? bikeId = null,
        string? gadgetId = null,
        string name = "Chain",
        double? intervalDistance = 3000,
        int? intervalDays = null,
        string? description = null,
        string? lastServiceDate = "2026-09-01") => new
        {
            bikeId,
            gadgetId,
            name,
            intervalDistance,
            intervalDays,
            lastServiceDate,
            description,
        };

    public const string CycleProgressFields = "id distanceSinceService daysSinceService status";

    public const string GarageQuery = $$"""
        query {
          bikes(first: 200) { nodes { id totalDistance totalTime maintenanceCycles { {{CycleProgressFields}} } } }
          gadgets(first: 200) { nodes { id totalDistance totalTime maintenanceCycles { {{CycleProgressFields}} } } }
        }
        """;

    public static JsonElement GarageItem(JsonElement garage, string list, string id) =>
        Nodes(garage, list).Single(n => Id(n) == id);

    public static double TotalDistance(JsonElement garage, string list, string id) =>
        GarageItem(garage, list, id).GetProperty("totalDistance").GetDouble();

    public static int TotalTime(JsonElement garage, string list, string id) =>
        GarageItem(garage, list, id).GetProperty("totalTime").GetInt32();

    public static JsonElement GarageCycle(JsonElement garage, string list, string parentId, string cycleId) =>
        GarageItem(garage, list, parentId).GetProperty("maintenanceCycles").EnumerateArray().Single(c => Id(c) == cycleId);

    public static readonly string CreateCycleMutation = $$"""
        mutation($input: MaintenanceCycleInput!) { createMaintenanceCycle(maintenanceCycle: $input) { {{CycleFields}} } }
        """;

    public static readonly string UpdateCycleMutation = $$"""
        mutation($id: ID!, $input: MaintenanceCycleInput!) { updateMaintenanceCycle(id: $id, maintenanceCycle: $input) { {{CycleFields}} } }
        """;

    public static readonly string CycleNodeQuery = $$"""
        query($id: ID!) { node(id: $id) { ... on MaintenanceCycle { {{CycleFields}} } } }
        """;

    public static async Task<JsonElement> CreateCycleAsync(HttpClient client, object input) =>
        (await DataAsync(client, CreateCycleMutation, new { input })).GetProperty("createMaintenanceCycle");

    public static string Id(JsonElement element) => element.GetProperty("id").GetString()!;

    public static IReadOnlyList<string> Ids(IEnumerable<JsonElement> elements) => elements.Select(Id).ToList();

    public static IReadOnlyList<string> TagNames(JsonElement element) =>
        element.GetProperty("tags").EnumerateArray().Select(t => t.GetProperty("name").GetString()!).ToList();
}
