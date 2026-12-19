namespace Athlify.Api.Domain.Common;

/// <summary>Trims optional text and maps blank input to <c>null</c>.</summary>
public static class Text
{
    public static string? OrNull(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
