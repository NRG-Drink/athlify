using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athlify.Model.Database.Migrations
{
    /// <inheritdoc />
    public partial class MoodAndWindAsIntegers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                ALTER TABLE "Activities"
                    ALTER COLUMN "Mood" TYPE integer USING (CASE "Mood"
                        WHEN 'VeryBad' THEN 1 WHEN 'Bad' THEN 2 WHEN 'Neutral' THEN 3
                        WHEN 'Good' THEN 4 WHEN 'VeryGood' THEN 5 END),
                    ALTER COLUMN "Wind" TYPE integer USING (CASE "Wind"
                        WHEN 'Calm' THEN 1 WHEN 'Light' THEN 2 WHEN 'Moderate' THEN 3
                        WHEN 'Strong' THEN 4 WHEN 'Stormy' THEN 5 END);
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                ALTER TABLE "Activities"
                    ALTER COLUMN "Mood" TYPE text USING (CASE "Mood"
                        WHEN 1 THEN 'VeryBad' WHEN 2 THEN 'Bad' WHEN 3 THEN 'Neutral'
                        WHEN 4 THEN 'Good' WHEN 5 THEN 'VeryGood' END),
                    ALTER COLUMN "Wind" TYPE text USING (CASE "Wind"
                        WHEN 1 THEN 'Calm' WHEN 2 THEN 'Light' WHEN 3 THEN 'Moderate'
                        WHEN 4 THEN 'Strong' WHEN 5 THEN 'Stormy' END);
                """);
        }
    }
}
