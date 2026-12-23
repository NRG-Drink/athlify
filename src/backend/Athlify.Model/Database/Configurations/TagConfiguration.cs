using Athlify.Model.Common;
using Athlify.Model.Tags;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class TagConfiguration : IEntityTypeConfiguration<Tag>
{
    public void Configure(EntityTypeBuilder<Tag> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(t => t.Name).HasMaxLength(UserListEntry.MaxNameLength);
        builder.Property(t => t.NormalizedName).HasMaxLength(UserListEntry.MaxNameLength);
        builder.HasIndex(t => new { t.UserId, t.NormalizedName }).IsUnique();
    }
}
