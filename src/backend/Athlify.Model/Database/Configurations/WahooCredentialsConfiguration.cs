using Athlify.Model.Users;
using Athlify.Model.Wahoo;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Athlify.Model.Database.Configurations;

public sealed class WahooCredentialsConfiguration : IEntityTypeConfiguration<WahooCredentials>
{
    public void Configure(EntityTypeBuilder<WahooCredentials> builder)
    {
        builder.HasOne<User>().WithOne().HasForeignKey<WahooCredentials>(c => c.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(c => c.ClientId).HasMaxLength(WahooCredentials.MaxLength);
    }
}
