namespace Athlify.Model.Common;

/// <summary>An entry of a per-user list with a unique name.</summary>
public abstract class UserListEntry : Entity, IOwned
{
    public const int MaxNameLength = 50;

    public int UserId { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Upper-case <see cref="Name"/> for the case-insensitive unique index.</summary>
    public string NormalizedName { get; set; } = string.Empty;

    public void Rename(string name)
    {
        Name = name.Trim();
        NormalizedName = Normalize(name);
    }

    public static string Normalize(string name) => name.Trim().ToUpperInvariant();
}
