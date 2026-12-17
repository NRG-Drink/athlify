using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athlify.Model.Database.Migrations
{
    /// <inheritdoc />
    public partial class SeedInitialDashboardViews : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                INSERT INTO "SavedViews" ("UserId", "Scope", "Name", "Version", "Data", "Uid", "CreatedAt", "ModifiedAt")
                SELECT u."Id",
                       'Dashboard',
                       CASE WHEN u."Language" = 'En' THEN p."EnglishName" ELSE p."GermanName" END,
                       1,
                       jsonb_build_object('search', 'period=' || p."Period" || '&group=' || p."Grouping"),
                       gen_random_uuid(),
                       now(),
                       now()
                FROM "Users" u
                CROSS JOIN (VALUES
                    ('42d', 'day', '42 Tage', '42 days'),
                    ('ytd', 'week', 'YTD', 'YTD'),
                    ('firstHalf', 'week', '1. Halbjahr', 'First half'),
                    ('secondHalf', 'week', '2. Halbjahr', 'Second half'),
                    ('fullYear', 'month', 'Ganzes Jahr', 'Full year'),
                    ('all', 'year', 'Alle Daten', 'All data')
                ) AS p ("Period", "Grouping", "GermanName", "EnglishName")
                ON CONFLICT ("UserId", "Scope", "Name") DO NOTHING;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DELETE FROM "SavedViews" v
                USING (VALUES
                    ('42d', 'day', '42 Tage', '42 days'),
                    ('ytd', 'week', 'YTD', 'YTD'),
                    ('firstHalf', 'week', '1. Halbjahr', 'First half'),
                    ('secondHalf', 'week', '2. Halbjahr', 'Second half'),
                    ('fullYear', 'month', 'Ganzes Jahr', 'Full year'),
                    ('all', 'year', 'Alle Daten', 'All data')
                ) AS p ("Period", "Grouping", "GermanName", "EnglishName")
                WHERE v."Scope" = 'Dashboard'
                  AND v."Name" IN (p."GermanName", p."EnglishName")
                  AND v."Data" = jsonb_build_object('search', 'period=' || p."Period" || '&group=' || p."Grouping");
                """);
        }
    }
}
