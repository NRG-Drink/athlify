namespace Athlify.Api.Domain.Common;

/// <summary>An entry of a list each user manages themselves: its name is unique per user and orders the list.</summary>
public abstract class UserListEntry : Entity, IOwned
{
    public const int MaxNameLength = 50;

    public int UserId { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Upper-case <see cref="Name"/>; its unique index makes names unique per user, ignoring case.</summary>
    public string NormalizedName { get; set; } = string.Empty;

    public void Rename(string name)
    {
        Name = name.Trim();
        NormalizedName = Normalize(name);
    }

    public static string Normalize(string name) => name.Trim().ToUpperInvariant();
}
