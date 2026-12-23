using Athlify.Model.Users;
using Athlify.Model.Wahoo;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class WahooConnectionConfiguration : IEntityTypeConfiguration<WahooConnection>
{
    public void Configure(EntityTypeBuilder<WahooConnection> builder)
    {
        builder.HasOne<User>().WithOne().HasForeignKey<WahooConnection>(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(c => c.WahooUserId).IsUnique();
        builder.Property(c => c.LastSyncError).HasMaxLength(50);
    }
}
