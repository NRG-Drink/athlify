using Athlify.Model.Common;
using Athlify.Model.Events;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class EventTypeConfiguration : IEntityTypeConfiguration<EventType>
{
    public void Configure(EntityTypeBuilder<EventType> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(t => t.Name).HasMaxLength(UserListEntry.MaxNameLength);
        builder.Property(t => t.NormalizedName).HasMaxLength(UserListEntry.MaxNameLength);
        builder.Property(t => t.SystemKey).HasMaxLength(EventType.MaxSystemKeyLength);
        builder.HasIndex(t => new { t.UserId, t.NormalizedName }).IsUnique();
        builder.HasIndex(t => new { t.UserId, t.SystemKey }).IsUnique();
    }
}
