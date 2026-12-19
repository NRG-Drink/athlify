namespace Athlify.Api.Domain.Common;

public static class UtcDateTime
{
    /// <summary>How many days after now (UTC) an activity date or a last service date may lie.</summary>
    public const int FutureToleranceDays = 1;

    public static DateTime Normalize(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc),
    };

    public static DateTime? Normalize(DateTime? value) => value is null ? null : Normalize(value.Value);
}
