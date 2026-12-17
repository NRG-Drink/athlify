using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athlify.Model.Database.Migrations
{
    /// <summary>
    /// Links every gadget to the activities it inherited from its mounted bicycles, so the totals stay the same when a
    /// gadget counts only linked activities. The old rule applied from the gadget's purchase to its deactivation day
    /// (UTC, both included, a missing day leaves that side open). Soft-deleted activities and merge originals are
    /// linked too, so a restored or split activity keeps the totals.
    /// </summary>
    public partial class LinkMountedGadgetsToActivities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                INSERT INTO "ActivityGadgets" ("ActivitiesId", "GadgetsId")
                SELECT DISTINCT a."Id", g."Id"
                FROM "Gadgets" g
                JOIN "BikeGadgets" bg ON bg."GadgetsId" = g."Id"
                JOIN "Activities" a ON a."BikeId" = bg."BikesId"
                WHERE (g."PurchaseDate" IS NULL OR (a."Date" AT TIME ZONE 'UTC')::date >= g."PurchaseDate")
                  AND (g."DeactivationDate" IS NULL OR (a."Date" AT TIME ZONE 'UTC')::date <= g."DeactivationDate")
                ON CONFLICT ("ActivitiesId", "GadgetsId") DO NOTHING;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
        }
    }
}
