using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athlify.Model.Database.Migrations;

/// <inheritdoc />
public partial class _20261226162255_AddAvatars : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "CK_Images_OneOwner",
            table: "Images");

        migrationBuilder.AddColumn<int>(
            name: "AvatarUserId",
            table: "Images",
            type: "integer",
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "IX_Images_AvatarUserId",
            table: "Images",
            column: "AvatarUserId",
            unique: true);

        migrationBuilder.AddCheckConstraint(
            name: "CK_Images_OneOwner",
            table: "Images",
            sql: "(CASE WHEN \"BikeId\" IS NULL THEN 0 ELSE 1 END) + (CASE WHEN \"GadgetId\" IS NULL THEN 0 ELSE 1 END) + (CASE WHEN \"AvatarUserId\" IS NULL THEN 0 ELSE 1 END) = 1 AND (\"AvatarUserId\" IS NULL OR \"AvatarUserId\" = \"UserId\")");

        migrationBuilder.AddForeignKey(
            name: "FK_Images_Users_AvatarUserId",
            table: "Images",
            column: "AvatarUserId",
            principalTable: "Users",
            principalColumn: "Id",
            onDelete: ReferentialAction.Cascade);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_Images_Users_AvatarUserId",
            table: "Images");

        migrationBuilder.DropIndex(
            name: "IX_Images_AvatarUserId",
            table: "Images");

        migrationBuilder.DropCheckConstraint(
            name: "CK_Images_OneOwner",
            table: "Images");

        migrationBuilder.DropColumn(
            name: "AvatarUserId",
            table: "Images");

        migrationBuilder.AddCheckConstraint(
            name: "CK_Images_OneOwner",
            table: "Images",
            sql: "(\"BikeId\" IS NULL) <> (\"GadgetId\" IS NULL)");
    }
}
