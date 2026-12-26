using Athlify.Model.Images;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class ImageVariantConfiguration : IEntityTypeConfiguration<ImageVariant>
{
    public void Configure(EntityTypeBuilder<ImageVariant> builder)
    {
        builder.HasKey(variant => new { variant.ImageId, variant.Size });
        builder.Property(variant => variant.Size).HasMaxLength(8);
    }
}
