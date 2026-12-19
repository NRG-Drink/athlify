using Athlify.Model.Events;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class EventConfiguration : IEntityTypeConfiguration<Event>
{
    public void Configure(EntityTypeBuilder<Event> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(e => e.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(e => e.Name).HasMaxLength(Event.MaxNameLength);
        builder.Property(e => e.Description).HasMaxLength(Event.MaxDescriptionLength);
        builder.HasIndex(e => new { e.UserId, e.StartDate });
        builder.HasOne(e => e.Type)
            .WithMany(t => t.Events)
            .HasForeignKey(e => e.TypeId)
            .OnDelete(DeleteBehavior.SetNull);
        builder.ToTable(t => t.HasCheckConstraint(
            "CK_Events_AtMostOneEquipment",
            "\"BikeId\" IS NULL OR \"GadgetId\" IS NULL"));
        builder.HasOne(e => e.Bike)
            .WithMany(b => b.Events)
            .HasForeignKey(e => e.BikeId)
            .OnDelete(DeleteBehavior.SetNull);
        builder.HasOne(e => e.Gadget)
            .WithMany(g => g.Events)
            .HasForeignKey(e => e.GadgetId)
            .OnDelete(DeleteBehavior.SetNull);
        builder.HasMany(e => e.Tags).WithMany(t => t.Events).UsingEntity("EventTags");
    }
}
