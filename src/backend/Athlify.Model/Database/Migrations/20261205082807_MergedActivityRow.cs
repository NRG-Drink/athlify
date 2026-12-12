using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Athlify.Model.Database.Migrations
{
    /// <inheritdoc />
    public partial class MergedActivityRow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Activities_ActivityMerges_MergeId",
                table: "Activities");

            migrationBuilder.RenameColumn(
                name: "MergeId",
                table: "Activities",
                newName: "MergedIntoId");

            migrationBuilder.RenameIndex(
                name: "IX_Activities_MergeId",
                table: "Activities",
                newName: "IX_Activities_MergedIntoId");

            // MergedIntoId still holds the old merge ids here. Each merge becomes a merged activity row that starts
            // with its first active original's fields and the stored totals; the originals then point to that row.
            migrationBuilder.Sql("""
                ALTER TABLE "Activities" ADD COLUMN "LegacyMergeId" integer;

                INSERT INTO "Activities" ("Uid", "CreatedAt", "ModifiedAt", "UserId", "Date", "Type", "Time", "Distance",
                    "AverageSpeed", "ElevationGain", "Tss", "Description", "HeartRateMin", "HeartRateMax",
                    "HeartRateAverage", "Mood", "Effort", "Wind", "Source", "VehicleId", "LegacyMergeId")
                SELECT gen_random_uuid(), m."CreatedAt", now(), m."UserId", f."Date", f."Type", m."TotalTime",
                    m."TotalDistance",
                    CASE WHEN m."TotalTime" > 0 THEN m."TotalDistance" / (m."TotalTime" / 3600.0) END,
                    m."TotalElevationGain", m."TotalTss", COALESCE(m."Name", f."Description"), f."HeartRateMin",
                    f."HeartRateMax", f."HeartRateAverage", f."Mood", f."Effort", f."Wind", 'Merged', f."VehicleId",
                    m."Id"
                FROM "ActivityMerges" m
                JOIN LATERAL (
                    SELECT a.* FROM "Activities" a
                    WHERE a."MergedIntoId" = m."Id" AND a."DeletedAt" IS NULL
                    ORDER BY a."Date", a."Id" LIMIT 1) f ON true;

                UPDATE "Activities" SET "MergedIntoId" = NULL
                WHERE "LegacyMergeId" IS NULL AND "MergedIntoId" IS NOT NULL
                  AND "MergedIntoId" NOT IN (SELECT "LegacyMergeId" FROM "Activities" WHERE "LegacyMergeId" IS NOT NULL);

                UPDATE "Activities" a SET "MergedIntoId" = n."Id"
                FROM "Activities" n
                WHERE a."LegacyMergeId" IS NULL AND n."LegacyMergeId" = a."MergedIntoId";

                INSERT INTO "ActivityTags" ("ActivitiesId", "TagsId")
                SELECT n."Id", t."TagsId" FROM "Activities" n
                JOIN LATERAL (
                    SELECT a."Id" FROM "Activities" a
                    WHERE a."MergedIntoId" = n."Id" AND a."DeletedAt" IS NULL
                    ORDER BY a."Date", a."Id" LIMIT 1) f ON true
                JOIN "ActivityTags" t ON t."ActivitiesId" = f."Id"
                WHERE n."LegacyMergeId" IS NOT NULL;

                INSERT INTO "ActivityGadgets" ("ActivitiesId", "GadgetsId")
                SELECT n."Id", g."GadgetsId" FROM "Activities" n
                JOIN LATERAL (
                    SELECT a."Id" FROM "Activities" a
                    WHERE a."MergedIntoId" = n."Id" AND a."DeletedAt" IS NULL
                    ORDER BY a."Date", a."Id" LIMIT 1) f ON true
                JOIN "ActivityGadgets" g ON g."ActivitiesId" = f."Id"
                WHERE n."LegacyMergeId" IS NOT NULL;

                ALTER TABLE "Activities" DROP COLUMN "LegacyMergeId";
                """);

            migrationBuilder.DropTable(
                name: "ActivityMerges");

            migrationBuilder.AddForeignKey(
                name: "FK_Activities_Activities_MergedIntoId",
                table: "Activities",
                column: "MergedIntoId",
                principalTable: "Activities",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Activities_Activities_MergedIntoId",
                table: "Activities");

            migrationBuilder.RenameColumn(
                name: "MergedIntoId",
                table: "Activities",
                newName: "MergeId");

            migrationBuilder.RenameIndex(
                name: "IX_Activities_MergedIntoId",
                table: "Activities",
                newName: "IX_Activities_MergeId");

            migrationBuilder.CreateTable(
                name: "ActivityMerges",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ModifiedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    TotalDistance = table.Column<double>(type: "double precision", nullable: false),
                    TotalElevationGain = table.Column<double>(type: "double precision", nullable: true),
                    TotalTime = table.Column<int>(type: "integer", nullable: false),
                    TotalTss = table.Column<double>(type: "double precision", nullable: true),
                    Uid = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ActivityMerges", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ActivityMerges_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ActivityMerges_Uid",
                table: "ActivityMerges",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ActivityMerges_UserId",
                table: "ActivityMerges",
                column: "UserId");

            // The merged activities become merge records again; their edits to the totals are kept, the rows go.
            migrationBuilder.Sql("""
                INSERT INTO "ActivityMerges" ("Uid", "CreatedAt", "ModifiedAt", "UserId", "Name", "TotalTime",
                    "TotalDistance", "TotalElevationGain", "TotalTss")
                SELECT "Uid", "CreatedAt", now(), "UserId", "Description", "Time", "Distance", "ElevationGain", "Tss"
                FROM "Activities" WHERE "Source" = 'Merged';

                UPDATE "Activities" SET "MergeId" = m."Id"
                FROM "Activities" n JOIN "ActivityMerges" m ON m."Uid" = n."Uid"
                WHERE "Activities"."MergeId" = n."Id" AND n."Source" = 'Merged';

                DELETE FROM "Activities" WHERE "Source" = 'Merged';
                """);

            migrationBuilder.AddForeignKey(
                name: "FK_Activities_ActivityMerges_MergeId",
                table: "Activities",
                column: "MergeId",
                principalTable: "ActivityMerges",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }
    }
}
