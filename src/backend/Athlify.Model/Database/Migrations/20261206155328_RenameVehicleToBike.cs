using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athlify.Model.Database.Migrations
{
    /// <inheritdoc />
    public partial class RenameVehicleToBike : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_MaintenanceCycles_ExactlyOneParent",
                table: "MaintenanceCycles");

            migrationBuilder.RenameTable(
                name: "Vehicles",
                newName: "Bikes");

            migrationBuilder.RenameTable(
                name: "VehicleGadgets",
                newName: "BikeGadgets");

            migrationBuilder.RenameTable(
                name: "VehiclePhotos",
                newName: "BikePhotos");

            migrationBuilder.RenameTable(
                name: "VehicleTags",
                newName: "BikeTags");

            migrationBuilder.RenameColumn(
                name: "VehiclesId",
                table: "BikeGadgets",
                newName: "BikesId");

            migrationBuilder.RenameColumn(
                name: "VehiclesId",
                table: "BikeTags",
                newName: "BikesId");

            migrationBuilder.RenameColumn(
                name: "VehicleId",
                table: "BikePhotos",
                newName: "BikeId");

            migrationBuilder.RenameColumn(
                name: "VehicleId",
                table: "MaintenanceCycles",
                newName: "BikeId");

            migrationBuilder.RenameColumn(
                name: "VehicleId",
                table: "Activities",
                newName: "BikeId");

            migrationBuilder.RenameIndex(
                name: "IX_Vehicles_Uid",
                table: "Bikes",
                newName: "IX_Bikes_Uid");

            migrationBuilder.RenameIndex(
                name: "IX_Vehicles_UserId",
                table: "Bikes",
                newName: "IX_Bikes_UserId");

            migrationBuilder.RenameIndex(
                name: "IX_VehicleGadgets_VehiclesId",
                table: "BikeGadgets",
                newName: "IX_BikeGadgets_BikesId");

            migrationBuilder.RenameIndex(
                name: "IX_VehiclePhotos_UserId",
                table: "BikePhotos",
                newName: "IX_BikePhotos_UserId");

            migrationBuilder.RenameIndex(
                name: "IX_VehicleTags_VehiclesId",
                table: "BikeTags",
                newName: "IX_BikeTags_BikesId");

            migrationBuilder.RenameIndex(
                name: "IX_MaintenanceCycles_VehicleId",
                table: "MaintenanceCycles",
                newName: "IX_MaintenanceCycles_BikeId");

            migrationBuilder.RenameIndex(
                name: "IX_Activities_VehicleId",
                table: "Activities",
                newName: "IX_Activities_BikeId");

            migrationBuilder.Sql("ALTER TABLE \"Bikes\" RENAME CONSTRAINT \"PK_Vehicles\" TO \"PK_Bikes\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeGadgets\" RENAME CONSTRAINT \"PK_VehicleGadgets\" TO \"PK_BikeGadgets\";");

            migrationBuilder.Sql("ALTER TABLE \"BikePhotos\" RENAME CONSTRAINT \"PK_VehiclePhotos\" TO \"PK_BikePhotos\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeTags\" RENAME CONSTRAINT \"PK_VehicleTags\" TO \"PK_BikeTags\";");

            migrationBuilder.Sql("ALTER TABLE \"Bikes\" RENAME CONSTRAINT \"FK_Vehicles_Users_UserId\" TO \"FK_Bikes_Users_UserId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeGadgets\" RENAME CONSTRAINT \"FK_VehicleGadgets_Gadgets_GadgetsId\" TO \"FK_BikeGadgets_Gadgets_GadgetsId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeGadgets\" RENAME CONSTRAINT \"FK_VehicleGadgets_Vehicles_VehiclesId\" TO \"FK_BikeGadgets_Bikes_BikesId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikePhotos\" RENAME CONSTRAINT \"FK_VehiclePhotos_Users_UserId\" TO \"FK_BikePhotos_Users_UserId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikePhotos\" RENAME CONSTRAINT \"FK_VehiclePhotos_Vehicles_VehicleId\" TO \"FK_BikePhotos_Bikes_BikeId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeTags\" RENAME CONSTRAINT \"FK_VehicleTags_Tags_TagsId\" TO \"FK_BikeTags_Tags_TagsId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeTags\" RENAME CONSTRAINT \"FK_VehicleTags_Vehicles_VehiclesId\" TO \"FK_BikeTags_Bikes_BikesId\";");

            migrationBuilder.Sql("ALTER TABLE \"Activities\" RENAME CONSTRAINT \"FK_Activities_Vehicles_VehicleId\" TO \"FK_Activities_Bikes_BikeId\";");

            migrationBuilder.Sql("ALTER TABLE \"MaintenanceCycles\" RENAME CONSTRAINT \"FK_MaintenanceCycles_Vehicles_VehicleId\" TO \"FK_MaintenanceCycles_Bikes_BikeId\";");

            migrationBuilder.AddCheckConstraint(
                name: "CK_MaintenanceCycles_ExactlyOneParent",
                table: "MaintenanceCycles",
                sql: "(\"BikeId\" IS NULL) <> (\"GadgetId\" IS NULL)");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_MaintenanceCycles_ExactlyOneParent",
                table: "MaintenanceCycles");

            migrationBuilder.Sql("ALTER TABLE \"MaintenanceCycles\" RENAME CONSTRAINT \"FK_MaintenanceCycles_Bikes_BikeId\" TO \"FK_MaintenanceCycles_Vehicles_VehicleId\";");

            migrationBuilder.Sql("ALTER TABLE \"Activities\" RENAME CONSTRAINT \"FK_Activities_Bikes_BikeId\" TO \"FK_Activities_Vehicles_VehicleId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeTags\" RENAME CONSTRAINT \"FK_BikeTags_Bikes_BikesId\" TO \"FK_VehicleTags_Vehicles_VehiclesId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeTags\" RENAME CONSTRAINT \"FK_BikeTags_Tags_TagsId\" TO \"FK_VehicleTags_Tags_TagsId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikePhotos\" RENAME CONSTRAINT \"FK_BikePhotos_Bikes_BikeId\" TO \"FK_VehiclePhotos_Vehicles_VehicleId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikePhotos\" RENAME CONSTRAINT \"FK_BikePhotos_Users_UserId\" TO \"FK_VehiclePhotos_Users_UserId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeGadgets\" RENAME CONSTRAINT \"FK_BikeGadgets_Bikes_BikesId\" TO \"FK_VehicleGadgets_Vehicles_VehiclesId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeGadgets\" RENAME CONSTRAINT \"FK_BikeGadgets_Gadgets_GadgetsId\" TO \"FK_VehicleGadgets_Gadgets_GadgetsId\";");

            migrationBuilder.Sql("ALTER TABLE \"Bikes\" RENAME CONSTRAINT \"FK_Bikes_Users_UserId\" TO \"FK_Vehicles_Users_UserId\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeTags\" RENAME CONSTRAINT \"PK_BikeTags\" TO \"PK_VehicleTags\";");

            migrationBuilder.Sql("ALTER TABLE \"BikePhotos\" RENAME CONSTRAINT \"PK_BikePhotos\" TO \"PK_VehiclePhotos\";");

            migrationBuilder.Sql("ALTER TABLE \"BikeGadgets\" RENAME CONSTRAINT \"PK_BikeGadgets\" TO \"PK_VehicleGadgets\";");

            migrationBuilder.Sql("ALTER TABLE \"Bikes\" RENAME CONSTRAINT \"PK_Bikes\" TO \"PK_Vehicles\";");

            migrationBuilder.RenameIndex(
                name: "IX_Activities_BikeId",
                table: "Activities",
                newName: "IX_Activities_VehicleId");

            migrationBuilder.RenameIndex(
                name: "IX_MaintenanceCycles_BikeId",
                table: "MaintenanceCycles",
                newName: "IX_MaintenanceCycles_VehicleId");

            migrationBuilder.RenameIndex(
                name: "IX_BikeTags_BikesId",
                table: "BikeTags",
                newName: "IX_VehicleTags_VehiclesId");

            migrationBuilder.RenameIndex(
                name: "IX_BikePhotos_UserId",
                table: "BikePhotos",
                newName: "IX_VehiclePhotos_UserId");

            migrationBuilder.RenameIndex(
                name: "IX_BikeGadgets_BikesId",
                table: "BikeGadgets",
                newName: "IX_VehicleGadgets_VehiclesId");

            migrationBuilder.RenameIndex(
                name: "IX_Bikes_UserId",
                table: "Bikes",
                newName: "IX_Vehicles_UserId");

            migrationBuilder.RenameIndex(
                name: "IX_Bikes_Uid",
                table: "Bikes",
                newName: "IX_Vehicles_Uid");

            migrationBuilder.RenameColumn(
                name: "BikeId",
                table: "Activities",
                newName: "VehicleId");

            migrationBuilder.RenameColumn(
                name: "BikeId",
                table: "MaintenanceCycles",
                newName: "VehicleId");

            migrationBuilder.RenameColumn(
                name: "BikeId",
                table: "BikePhotos",
                newName: "VehicleId");

            migrationBuilder.RenameColumn(
                name: "BikesId",
                table: "BikeTags",
                newName: "VehiclesId");

            migrationBuilder.RenameColumn(
                name: "BikesId",
                table: "BikeGadgets",
                newName: "VehiclesId");

            migrationBuilder.RenameTable(
                name: "BikeTags",
                newName: "VehicleTags");

            migrationBuilder.RenameTable(
                name: "BikePhotos",
                newName: "VehiclePhotos");

            migrationBuilder.RenameTable(
                name: "BikeGadgets",
                newName: "VehicleGadgets");

            migrationBuilder.RenameTable(
                name: "Bikes",
                newName: "Vehicles");

            migrationBuilder.AddCheckConstraint(
                name: "CK_MaintenanceCycles_ExactlyOneParent",
                table: "MaintenanceCycles",
                sql: "(\"VehicleId\" IS NULL) <> (\"GadgetId\" IS NULL)");
        }
    }
}
