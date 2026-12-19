using Athlify.Model.Common;
using Athlify.Model.Gadgets;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class GadgetConfiguration : IEntityTypeConfiguration<Gadget>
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
