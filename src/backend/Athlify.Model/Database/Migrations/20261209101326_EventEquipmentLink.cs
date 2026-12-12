using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athlify.Model.Database.Migrations
{
    /// <inheritdoc />
    public partial class EventEquipmentLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "BikeId",
                table: "Events",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "GadgetId",
                table: "Events",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Events_BikeId",
                table: "Events",
                column: "BikeId");

            migrationBuilder.CreateIndex(
                name: "IX_Events_GadgetId",
                table: "Events",
                column: "GadgetId");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Events_AtMostOneEquipment",
                table: "Events",
                sql: "\"BikeId\" IS NULL OR \"GadgetId\" IS NULL");

            migrationBuilder.AddForeignKey(
                name: "FK_Events_Bikes_BikeId",
                table: "Events",
                column: "BikeId",
                principalTable: "Bikes",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Events_Gadgets_GadgetId",
                table: "Events",
                column: "GadgetId",
                principalTable: "Gadgets",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Events_Bikes_BikeId",
                table: "Events");

            migrationBuilder.DropForeignKey(
                name: "FK_Events_Gadgets_GadgetId",
                table: "Events");

            migrationBuilder.DropIndex(
                name: "IX_Events_BikeId",
                table: "Events");

            migrationBuilder.DropIndex(
                name: "IX_Events_GadgetId",
                table: "Events");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Events_AtMostOneEquipment",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "BikeId",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "GadgetId",
                table: "Events");
        }
    }
}
