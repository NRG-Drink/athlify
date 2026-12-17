using Athlify.Model.Activities;
using Athlify.Model.Auth;
using Athlify.Model.Body;
using Athlify.Model.Common;
using Athlify.Model.Events;
using Athlify.Model.Gadgets;
using Athlify.Model.SavedViews;
using Athlify.Model.Tags;
using Athlify.Model.Users;
using Athlify.Model.Bikes;
using Athlify.Model.Wahoo;
using Microsoft.EntityFrameworkCore;

namespace Athlify.Model.Database;

// cd .\Athlify.Model\
// dotnet ef migrations add Init --output-dir Database\Migrations
// dotnet ef database update --connection "Data Source=C:\path\to\Athlify.db"

/// <summary>
/// The single place that enforces ownership: every owned entity has the named query filter
/// <see cref="OwnerFilter"/>, and <see cref="SaveChangesAsync(CancellationToken)"/> assigns new records to the
/// signed-in user. Resolvers therefore never filter by user themselves.
/// </summary>
public class AthlifyDbContext(DbContextOptions<AthlifyDbContext> options, ICurrentUser currentUser)
    : DbContext(options)
{
    public const string OwnerFilter = "Owner";

    /// <summary>Hides soft-deleted activities; Wahoo synchronization and deletes that must see them ignore it.</summary>
    public const string NotDeletedFilter = "NotDeleted";

    /// <summary>Hides the originals of a merged activity; the merge mutations and the originals list ignore it.</summary>
    public const string NotMergeMemberFilter = "NotMergeMember";

    public DbSet<User> Users => Set<User>();
    public DbSet<BodyStats> BodyStats => Set<BodyStats>();
    public DbSet<Tag> Tags => Set<Tag>();
    public DbSet<SavedView> SavedViews => Set<SavedView>();
    public DbSet<Bike> Bikes => Set<Bike>();
    public DbSet<BikePhoto> BikePhotos => Set<BikePhoto>();
    public DbSet<Gadget> Gadgets => Set<Gadget>();
    public DbSet<GadgetPhoto> GadgetPhotos => Set<GadgetPhoto>();
    public DbSet<MaintenanceCycle> MaintenanceCycles => Set<MaintenanceCycle>();
    public DbSet<Activity> Activities => Set<Activity>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<ActivityType> ActivityTypes => Set<ActivityType>();
    public DbSet<EventType> EventTypes => Set<EventType>();
    public DbSet<WahooConnection> WahooConnections => Set<WahooConnection>();
    public DbSet<WahooCredentials> WahooCredentials => Set<WahooCredentials>();
    public DbSet<WahooSkippedWorkout> WahooSkippedWorkouts => Set<WahooSkippedWorkout>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    /// <summary>
    /// Read by the query filters each time a query runs (EF Core parameterizes context members), so one
    /// model serves every user. Throws <c>NOT_AUTHENTICATED</c> when nobody is signed in.
    /// </summary>
    private int CurrentUserId => currentUser.UserId ?? throw DomainException.NotAuthenticated();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Strings keep the stored values readable and allow new enum members without rewriting data.
        configurationBuilder.Properties<Enum>().HaveConversion<string>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AthlifyDbContext).Assembly);

        foreach (var entityType in modelBuilder.Model.GetEntityTypes()
                     .Where(t => typeof(Entity).IsAssignableFrom(t.ClrType)))
        {
            modelBuilder.Entity(entityType.ClrType).HasIndex(nameof(Entity.Uid)).IsUnique();
        }

        modelBuilder.Entity<User>().HasQueryFilter(OwnerFilter, u => u.Id == CurrentUserId);
        modelBuilder.Entity<BodyStats>().HasQueryFilter(OwnerFilter, b => b.UserId == CurrentUserId);
        modelBuilder.Entity<Tag>().HasQueryFilter(OwnerFilter, t => t.UserId == CurrentUserId);
        modelBuilder.Entity<SavedView>().HasQueryFilter(OwnerFilter, v => v.UserId == CurrentUserId);
        modelBuilder.Entity<Bike>().HasQueryFilter(OwnerFilter, v => v.UserId == CurrentUserId);
        modelBuilder.Entity<BikePhoto>().HasQueryFilter(OwnerFilter, p => p.UserId == CurrentUserId);
        modelBuilder.Entity<Gadget>().HasQueryFilter(OwnerFilter, g => g.UserId == CurrentUserId);
        modelBuilder.Entity<GadgetPhoto>().HasQueryFilter(OwnerFilter, p => p.UserId == CurrentUserId);
        modelBuilder.Entity<MaintenanceCycle>().HasQueryFilter(OwnerFilter, m => m.UserId == CurrentUserId);
        modelBuilder.Entity<Activity>().HasQueryFilter(OwnerFilter, a => a.UserId == CurrentUserId);
        modelBuilder.Entity<Activity>().HasQueryFilter(NotDeletedFilter, a => a.DeletedAt == null);
        modelBuilder.Entity<Activity>().HasQueryFilter(NotMergeMemberFilter, a => a.MergedIntoId == null);
        modelBuilder.Entity<ActivityType>().HasQueryFilter(OwnerFilter, t => t.UserId == CurrentUserId);
        modelBuilder.Entity<Event>().HasQueryFilter(OwnerFilter, e => e.UserId == CurrentUserId);
        modelBuilder.Entity<EventType>().HasQueryFilter(OwnerFilter, t => t.UserId == CurrentUserId);
        modelBuilder.Entity<WahooConnection>().HasQueryFilter(OwnerFilter, c => c.UserId == CurrentUserId);
        modelBuilder.Entity<WahooCredentials>().HasQueryFilter(OwnerFilter, c => c.UserId == CurrentUserId);
        modelBuilder.Entity<WahooSkippedWorkout>().HasQueryFilter(OwnerFilter, s => s.UserId == CurrentUserId);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        StampEntries();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        StampEntries();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private void StampEntries()
    {
        var now = DateTime.UtcNow;
        foreach (var entry in ChangeTracker.Entries())
        {
            if (entry.State == EntityState.Added)
            {
                if (entry.Entity is IOwned { UserId: 0 } owned)
                {
                    owned.UserId = CurrentUserId;
                }

                if (entry.Entity is Entity added)
                {
                    added.CreatedAt = now;
                    added.ModifiedAt = now;
                }
            }
            else if (entry is { State: EntityState.Modified, Entity: Entity modified })
            {
                modified.ModifiedAt = now;
            }
        }
    }
}
