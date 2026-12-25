using Athlify.Model.SavedViews;
using Athlify.Model.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class SavedViewConfiguration : IEntityTypeConfiguration<SavedView>
{
    /// <summary>Longest stored <see cref="SavedView.Scope"/> name.</summary>
    private const int MaxScopeLength = 20;

    public void Configure(EntityTypeBuilder<SavedView> builder)
    {
        builder.HasOne<User>().WithMany().HasForeignKey(v => v.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(v => v.Scope).HasMaxLength(MaxScopeLength);
        builder.Property(v => v.Name).HasMaxLength(SavedView.MaxNameLength);
        builder.Property(v => v.Data).HasColumnType("jsonb");
        builder.Property(v => v.Position).HasDefaultValue(0);
        builder.HasIndex(v => new { v.UserId, v.Scope, v.Name }).IsUnique();
    }
}
