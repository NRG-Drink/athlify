using System.Text.Json;
using static Athlify.Api.Tests.GraphQl;

namespace Athlify.Api.Tests;

/// <summary>GraphQL documents and helpers for tags, bicycles and activities.</summary>
public static class DomainGraphQl
{
    public const string TagFields = "id name createdAt modifiedAt";

    public const string VehicleFields = """
        id uid brand model nickname purchaseDate description deactivationDate price source
        tags { id name }
        """;

    public const string ActivityFields = """
        id date type time elapsedTime distance averageSpeed elevationGain tss description
        heartRateMin heartRateMax heartRateAverage mood effort wind source wahooWorkoutId
        createdAt modifiedAt
        vehicle { id brand tags { id name } }
        gadgets { id model }
        tags { id name }
        """;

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

    public static object VehicleInput(
        string brand = "Canyon",
        string model = "Ultimate",
        string? purchaseDate = null,
        string? deactivationDate = null,
        decimal? price = null,
        params string[] tagIds) => new
        {
            brand,
            model,
            nickname = (string?)null,
            purchaseDate,
            description = (string?)null,
            deactivationDate,
            price,
            tagIds,
        };

    public static readonly string CreateVehicleMutation = $$"""
        mutation($input: VehicleInput!) { createVehicle(vehicle: $input) { {{VehicleFields}} } }
        """;

    public static readonly string UpdateVehicleMutation = $$"""
        mutation($id: ID!, $input: VehicleInput!) { updateVehicle(id: $id, vehicle: $input) { {{VehicleFields}} } }
        """;

    public const string DeleteVehicleMutation = "mutation($id: ID!) { deleteVehicle(id: $id) }";

    public static async Task<JsonElement> CreateVehicleAsync(HttpClient client, object? input = null) =>
        (await DataAsync(client, CreateVehicleMutation, new { input = input ?? VehicleInput() })).GetProperty("createVehicle");

    public static object ActivityInput(
        DateTime? date = null,
        string type = "ROAD",
        int time = 3600,
        double distance = 30,
        double? elevationGain = null,
        int? heartRateMin = null,
        int? heartRateMax = null,
        int? heartRateAverage = null,
        int? effort = null,
        string? mood = null,
        string? wind = null,
        string? vehicleId = null,
        string[]? gadgetIds = null,
        int? elapsedTime = null,
        params string[] tagIds) => new
        {
            date = date ?? DateTime.UtcNow.AddHours(-2),
            type,
            time,
            elapsedTime,
            distance,
            elevationGain,
            description = (string?)null,
            heartRateMin,
            heartRateMax,
            heartRateAverage,
            mood,
            effort,
            wind,
            vehicleId,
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
        HttpClient client, DateTime date, double distance, string? vehicleId = null, params string[] gadgetIds) =>
        Id(await CreateActivityAsync(client, ActivityInput(date: date, distance: distance, vehicleId: vehicleId, gadgetIds: gadgetIds)));

    public const string GadgetFields = """
        id brand model nickname purchaseDate description deactivationDate price source
        tags { id name } vehicles { id model } maintenanceCycles { id name }
        """;

    public static object GadgetInput(
        string brand = "Garmin",
        string model = "Edge 840",
        decimal? price = null,
        string[]? vehicleIds = null,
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
            vehicleIds = vehicleIds ?? [],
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

    public const string CycleFields = "id name intervalDistance intervalDays lastServiceDate description vehicle { id } gadget { id }";

    public static object CycleInput(
        string? vehicleId = null,
        string? gadgetId = null,
        string name = "Chain",
        double? intervalDistance = 3000,
        int? intervalDays = null,
        string? description = null,
        string? lastServiceDate = "2026-09-01") => new
        {
            vehicleId,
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
          vehicles(first: 200) { nodes { id totalDistance maintenanceCycles { {{CycleProgressFields}} } } }
          gadgets(first: 200) { nodes { id totalDistance maintenanceCycles { {{CycleProgressFields}} } } }
        }
        """;

    public static JsonElement GarageItem(JsonElement garage, string list, string id) =>
        Nodes(garage, list).Single(n => Id(n) == id);

    public static double TotalDistance(JsonElement garage, string list, string id) =>
        GarageItem(garage, list, id).GetProperty("totalDistance").GetDouble();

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
