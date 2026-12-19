namespace Athlify.Api.Domain.Common;

public static class EnumExtensions
{
    public static string ToName<TEnum>(this TEnum value) where TEnum : struct, Enum
        => Enum.GetName(value)
            ?? throw new ArgumentException($"Unknown {typeof(TEnum).Name} value: '{value}'.", nameof(value));

    public static TEnum ToEnum<TEnum>(this string value) where TEnum : struct, Enum
        => Enum.TryParse<TEnum>(value, ignoreCase: true, out var result)
            ? result
            : throw new ArgumentException($"Unknown {typeof(TEnum).Name} value: '{value}'.", nameof(value));

    public static bool TryParseEnum<TEnum>(this string? value, out TEnum result) where TEnum : struct, Enum
        => Enum.TryParse(value, ignoreCase: true, out result);
}
