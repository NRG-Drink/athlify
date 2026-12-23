using Athlify.Model.Activities;
using Athlify.Model.Common;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;
using Athlify.Model.SavedViews;
using Athlify.Model.Tags;
using Athlify.Model.Users;
using Athlify.Model.Bikes;
using Athlify.Model.Wahoo;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public class TagConfiguration : IEntityTypeConfiguration<Tag>
{
    public void Configure(EntityTypeBuilder<Tag> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(t => t.Name).HasMaxLength(UserListEntry.MaxNameLength);
        builder.Property(t => t.NormalizedName).HasMaxLength(UserListEntry.MaxNameLength);
        builder.HasIndex(t => new { t.UserId, t.NormalizedName }).IsUnique();
    }
}

public class ActivityTypeConfiguration : IEntityTypeConfiguration<ActivityType>
{
    public void Configure(EntityTypeBuilder<ActivityType> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(t => t.Name).HasMaxLength(UserListEntry.MaxNameLength);
        builder.Property(t => t.NormalizedName).HasMaxLength(UserListEntry.MaxNameLength);
        builder.Property(t => t.SystemKey).HasMaxLength(ActivityType.MaxSystemKeyLength);
        builder.HasIndex(t => new { t.UserId, t.NormalizedName }).IsUnique();
        builder.HasIndex(t => new { t.UserId, t.SystemKey }).IsUnique();
    }
}

public class EventTypeConfiguration : IEntityTypeConfiguration<EventType>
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

public class SavedViewConfiguration : IEntityTypeConfiguration<SavedView>
{
    /// <summary>Longest stored <see cref="SavedView.Scope"/> name.</summary>
    private const int MaxScopeLength = 20;

    public void Configure(EntityTypeBuilder<SavedView> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(v => v.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(v => v.Scope).HasMaxLength(MaxScopeLength);
        builder.Property(v => v.Name).HasMaxLength(SavedView.MaxNameLength);
        builder.Property(v => v.Data).HasColumnType("jsonb");
        builder.Property(v => v.Position).HasDefaultValue(0);
        builder.HasIndex(v => new { v.UserId, v.Scope, v.Name }).IsUnique();
    }
}

public class BikeConfiguration : IEntityTypeConfiguration<Bike>
{
    public void Configure(EntityTypeBuilder<Bike> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(v => v.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(v => v.Brand).HasMaxLength(Equipment.MaxNameLength);
        builder.Property(v => v.Model).HasMaxLength(Equipment.MaxNameLength);
        builder.Property(v => v.Nickname).HasMaxLength(Equipment.MaxNameLength);
        builder.Property(v => v.Description).HasMaxLength(Equipment.MaxDescriptionLength);
        builder.Property(v => v.Price).HasPrecision(Equipment.PricePrecision, Equipment.PriceScale);
        builder.HasMany(v => v.Tags).WithMany(t => t.Bikes).UsingEntity("BikeTags");
    }
}

public class BikePhotoConfiguration : IEntityTypeConfiguration<BikePhoto>
{
    public void Configure(EntityTypeBuilder<BikePhoto> builder)
    {
        builder.HasKey(photo => photo.BikeId);
        builder.HasOne<Bike>()
            .WithOne()
            .HasForeignKey<BikePhoto>(photo => photo.BikeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(photo => photo.UserId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Property(photo => photo.ContentType).HasMaxLength(32);
    }
}

public class GadgetPhotoConfiguration : IEntityTypeConfiguration<GadgetPhoto>
{
    public void Configure(EntityTypeBuilder<GadgetPhoto> builder)
    {
        builder.HasKey(photo => photo.GadgetId);
        builder.HasOne<Gadget>()
            .WithOne()
            .HasForeignKey<GadgetPhoto>(photo => photo.GadgetId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(photo => photo.UserId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Property(photo => photo.ContentType).HasMaxLength(32);
    }
}

public class ActivityConfiguration : IEntityTypeConfiguration<Activity>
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

public class GadgetConfiguration : IEntityTypeConfiguration<Gadget>
{
    public void Configure(EntityTypeBuilder<Gadget> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(g => g.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(g => g.Brand).HasMaxLength(Equipment.MaxNameLength);
        builder.Property(g => g.Model).HasMaxLength(Equipment.MaxNameLength);
        builder.Property(g => g.Nickname).HasMaxLength(Equipment.MaxNameLength);
        builder.Property(g => g.Description).HasMaxLength(Equipment.MaxDescriptionLength);
        builder.Property(g => g.Price).HasPrecision(Equipment.PricePrecision, Equipment.PriceScale);
        builder.HasMany(g => g.Tags).WithMany(t => t.Gadgets).UsingEntity("GadgetTags");
        builder.HasMany(g => g.Bikes).WithMany(v => v.Gadgets).UsingEntity("BikeGadgets");
    }
}

public class MaintenanceCycleConfiguration : IEntityTypeConfiguration<MaintenanceCycle>
{
    public void Configure(EntityTypeBuilder<MaintenanceCycle> builder)
    {
        builder.ToTable(t => t.HasCheckConstraint(
            "CK_MaintenanceCycles_ExactlyOneParent",
            "(\"BikeId\" IS NULL) <> (\"GadgetId\" IS NULL)"));
        builder.HasOne<User>().WithMany().HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(m => m.Bike)
            .WithMany(v => v.MaintenanceCycles)
            .HasForeignKey(m => m.BikeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne(m => m.Gadget)
            .WithMany(g => g.MaintenanceCycles)
            .HasForeignKey(m => m.GadgetId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.Property(m => m.Name).HasMaxLength(MaintenanceCycle.MaxNameLength);
        builder.Property(m => m.Description).HasMaxLength(MaintenanceCycle.MaxDescriptionLength);
    }
}

public class EventConfiguration : IEntityTypeConfiguration<Event>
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

public class WahooCredentialsConfiguration : IEntityTypeConfiguration<WahooCredentials>
{
    public void Configure(EntityTypeBuilder<WahooCredentials> builder)
    {
        builder.HasOne<User>().WithOne().HasForeignKey<WahooCredentials>(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(c => c.ClientId).HasMaxLength(WahooCredentials.MaxLength);
    }
}

public class WahooSkippedWorkoutConfiguration : IEntityTypeConfiguration<WahooSkippedWorkout>
{
    public void Configure(EntityTypeBuilder<WahooSkippedWorkout> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(s => new { s.UserId, s.WorkoutId }).IsUnique();
    }
}

public class WahooConnectionConfiguration : IEntityTypeConfiguration<WahooConnection>
{
    public void Configure(EntityTypeBuilder<WahooConnection> builder)
    {
        builder.HasOne<User>().WithOne().HasForeignKey<WahooConnection>(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(c => c.WahooUserId).IsUnique();
        builder.Property(c => c.LastSyncError).HasMaxLength(50);
    }
}
