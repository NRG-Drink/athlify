using Athlify.Model.Bikes;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class BikePhotoConfiguration : IEntityTypeConfiguration<BikePhoto>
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
