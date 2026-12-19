using Athlify.Model.Users;
using Athlify.Model.Wahoo;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class WahooSkippedWorkoutConfiguration : IEntityTypeConfiguration<WahooSkippedWorkout>
{
    public void Configure(EntityTypeBuilder<WahooSkippedWorkout> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(s => new { s.UserId, s.WorkoutId }).IsUnique();
    }
}
