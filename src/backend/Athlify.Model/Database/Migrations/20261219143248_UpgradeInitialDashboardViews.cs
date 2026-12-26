using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athlify.Model.Database.Migrations
{
    /// <inheritdoc />
    public partial class UpgradeInitialDashboardViews : Migration
    {
        /// <summary>The six seeded presets with their names per language.</summary>
        private const string Presets = """
            (VALUES
                ('42d', 'day', '42 Tage', '42 days'),
                ('ytd', 'week', 'YTD', 'YTD'),
                ('firstHalf', 'week', '1. Halbjahr', 'First half'),
                ('secondHalf', 'week', '2. Halbjahr', 'Second half'),
                ('fullYear', 'month', 'Ganzes Jahr', 'Full year'),
                ('all', 'year', 'Alle Daten', 'All data')
            ) AS p ("Period", "Grouping", "GermanName", "EnglishName")
            """;

        /// <summary>The preset as it was seeded: its filters only.</summary>
        private const string Version1Data =
            """jsonb_build_object('search', 'period=' || p."Period" || '&group=' || p."Grouping")""";

        /// <summary>The same preset with the default table columns and chart.</summary>
        private const string Version2Data = """
            jsonb_build_object(
                'filters', jsonb_build_object(
                    'period', p."Period",
                    'grouping', p."Grouping",
                    'typeIds', '[]'::jsonb,
                    'tagIds', '[]'::jsonb,
                    'layout', 'columns'),
                'sort', '[]'::jsonb,
                'columns', '[
                    {"colId": "period", "width": 150, "hide": false, "pinned": "left"},
                    {"colId": "count", "width": 110, "hide": false, "pinned": null},
                    {"colId": "hours", "width": 100, "hide": false, "pinned": null},
                    {"colId": "distance", "width": 120, "hide": false, "pinned": null},
                    {"colId": "elevationGain", "width": 120, "hide": false, "pinned": null},
                    {"colId": "tss", "width": 90, "hide": false, "pinned": null},
                    {"colId": "speed", "width": 110, "hide": false, "pinned": null},
                    {"colId": "weight", "width": 120, "hide": false, "pinned": null},
                    {"colId": "bodyFat", "width": 120, "hide": true, "pinned": null},
                    {"colId": "muscle", "width": 120, "hide": false, "pinned": null},
                    {"colId": "water", "width": 120, "hide": true, "pinned": null},
                    {"colId": "bone", "width": 120, "hide": true, "pinned": null},
                    {"colId": "ctl", "width": 120, "hide": false, "pinned": null},
                    {"colId": "atl", "width": 100, "hide": true, "pinned": null},
                    {"colId": "tsb", "width": 100, "hide": true, "pinned": null},
                    {"colId": "events", "width": 240, "hide": false, "pinned": null}
                ]'::jsonb,
                'extra', '{
                    "charts": [
                        {"id": "chart-1", "open": true, "metrics": ["track.distance"], "kinds": {}, "showEvents": true}
                    ],
                    "tableWidth": 40
                }'::jsonb)
            """;

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
            => Rewrite(migrationBuilder, fromVersion: 1, Version1Data, toVersion: 2, Version2Data);

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
            => Rewrite(migrationBuilder, fromVersion: 2, Version2Data, toVersion: 1, Version1Data);

        private void Rewrite(
            MigrationBuilder migrationBuilder, int fromVersion, string fromData, int toVersion, string toData)
            => migrationBuilder.Sql($"""
                UPDATE "SavedViews" v
                SET "Version" = {toVersion},
                    "Data" = {toData},
                    "ModifiedAt" = now()
                FROM {Presets}
                WHERE v."Scope" = 'Dashboard'
                  AND v."Version" = {fromVersion}
                  AND v."Name" IN (p."GermanName", p."EnglishName")
                  AND v."Data" = {fromData};
                """);
    }
}
