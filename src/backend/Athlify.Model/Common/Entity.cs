using HotChocolate.Types.Relay;

namespace Athlify.Model.Common;

/// <summary>
/// Identity and system timestamps shared by every domain entity. <see cref="AthlifyDbContext"/> sets
/// the timestamps when it saves; clients never send them.
/// </summary>
public abstract class Entity
{
    // Has to be an attribute on the property: the generated filter inputs only treat the id as a Relay global ID then.
    [ID]
    public int Id { get; set; }
    public Guid Uid { get; set; } = Guid.NewGuid();
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime ModifiedAt { get; set; } = DateTime.UtcNow;
}
