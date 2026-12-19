using Athlify.Model.Activities;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class ActivityConfiguration : IEntityTypeConfiguration<Activity>
{
    public void Configure(EntityTypeBuilder<Activity> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(a => a.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(a => a.Name).HasMaxLength(Activity.MaxNameLength);
        builder.Property(a => a.Description).HasMaxLength(Activity.MaxDescriptionLength);
        builder.HasIndex(a => new { a.UserId, a.Date });
        builder.HasIndex(a => new { a.UserId, a.WahooWorkoutId })
            .IsUnique()
            .HasFilter("\"WahooWorkoutId\" IS NOT NULL");
        builder.HasOne(a => a.Type)
            .WithMany(t => t.Activities)
            .HasForeignKey(a => a.TypeId)
            .OnDelete(DeleteBehavior.SetNull);
        builder.HasOne(a => a.Bike)
            .WithMany(v => v.Activities)
            .HasForeignKey(a => a.BikeId)
            .OnDelete(DeleteBehavior.SetNull);
        builder.HasMany(a => a.Tags).WithMany(t => t.Activities).UsingEntity("ActivityTags");
        builder.HasMany(a => a.Gadgets).WithMany(g => g.Activities).UsingEntity("ActivityGadgets");
        builder.HasOne(a => a.MergedInto)
            .WithMany(a => a.MergedActivities)
            .HasForeignKey(a => a.MergedIntoId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
