namespace Athlify.Api.Domain.Common;

public static class UtcDateTimeExtensions
{
    /// <summary>Days after now (UTC) that an activity date or a last service date may lie.</summary>
    public const int FutureToleranceDays = 1;

    public static DateTime ToUtc(this DateTime value)
        => value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => DateTime.SpecifyKind(value, DateTimeKind.Utc),
        };
}
