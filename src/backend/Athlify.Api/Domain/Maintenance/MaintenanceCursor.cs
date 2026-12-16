using System.Text.Json;
using Athlify.Api.Domain.Common;

namespace Athlify.Api.Domain.Maintenance;

/// <summary>
/// The cursor of a cycle in the urgency order. It holds the sort values and not a position, so a cycle that is
/// serviced or deleted between two pages does not make the next page skip another one.
/// </summary>
public sealed class MaintenanceCursor
{
    /// <summary>Rule of a cursor that this list did not create.</summary>
    public const string InvalidCursorRule = "INVALID_CURSOR";

    public string Encode(MaintenanceUrgency urgency)
        => Convert.ToBase64String(JsonSerializer.SerializeToUtf8Bytes(urgency));

    public MaintenanceUrgency? Decode(string? cursor, string field)
    {
        if (cursor is null)
        {
            return null;
        }

        try
        {
            var urgency = JsonSerializer.Deserialize<MaintenanceUrgency>(Convert.FromBase64String(cursor));
            if (urgency?.Name is not null)
            {
                return urgency;
            }
        }
        catch (Exception exception) when (exception is FormatException or JsonException)
        {
        }

        var errors = new ValidationErrors();
        errors.AddIf(true, "The cursor is invalid.", field, InvalidCursorRule);
        errors.ThrowIfAny();
        return null;
    }
}
