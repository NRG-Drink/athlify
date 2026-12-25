using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athlify.Model.Database.Migrations;

/// <inheritdoc />
public partial class AddActivityTypeColor : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "Color",
            table: "ActivityTypes",
            type: "text",
            nullable: false,
            defaultValue: "Gray");

        migrationBuilder.Sql(
            """
            UPDATE "ActivityTypes"
            SET "Color" = CASE "SystemKey"
                WHEN 'road' THEN 'Blue'
                WHEN 'mountain' THEN 'Green'
                WHEN 'gravel' THEN 'Orange'
                WHEN 'indoor' THEN 'Purple'
                ELSE "Color"
            END;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "Color",
            table: "ActivityTypes");
    }
}
