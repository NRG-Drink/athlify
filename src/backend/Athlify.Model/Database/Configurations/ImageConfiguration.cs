using Athlify.Model.Bikes;
using Athlify.Model.Gadgets;
using Athlify.Model.Images;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class ImageConfiguration : IEntityTypeConfiguration<Image>
{
    public void Configure(EntityTypeBuilder<Image> builder)
    {
        builder.ToTable(table => table.HasCheckConstraint(
            "CK_Images_OneOwner",
            "(CASE WHEN \"BikeId\" IS NULL THEN 0 ELSE 1 END)"
            + " + (CASE WHEN \"GadgetId\" IS NULL THEN 0 ELSE 1 END)"
            + " + (CASE WHEN \"AvatarUserId\" IS NULL THEN 0 ELSE 1 END) = 1"
            + " AND (\"AvatarUserId\" IS NULL OR \"AvatarUserId\" = \"UserId\")"));
        builder.HasOne<Bike>()
            .WithOne()
            .HasForeignKey<Image>(image => image.BikeId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Gadget>()
            .WithOne()
            .HasForeignKey<Image>(image => image.GadgetId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(image => image.UserId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<User>()
            .WithOne()
            .HasForeignKey<Image>(image => image.AvatarUserId)
            .OnDelete(DeleteBehavior.Cascade);
        builder.HasMany(image => image.Variants)
            .WithOne()
            .HasForeignKey(variant => variant.ImageId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
