using Athlify.Model.Activities;
using Athlify.Model.Common;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class ActivityTypeConfiguration : IEntityTypeConfiguration<ActivityType>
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
