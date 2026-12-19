using Athlify.Model.Bikes;
using Athlify.Model.Common;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class BikeConfiguration : IEntityTypeConfiguration<Bike>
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
