using Athlify.Model.Gadgets;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class GadgetPhotoConfiguration : IEntityTypeConfiguration<GadgetPhoto>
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
