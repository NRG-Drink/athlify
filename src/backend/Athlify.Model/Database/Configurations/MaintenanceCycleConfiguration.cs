using Athlify.Model.Bikes;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class MaintenanceCycleConfiguration : IEntityTypeConfiguration<MaintenanceCycle>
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
