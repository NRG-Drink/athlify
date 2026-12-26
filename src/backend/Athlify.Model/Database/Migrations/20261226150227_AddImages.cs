using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Athlify.Model.Database.Migrations;

/// <inheritdoc />
public partial class _20261226150227_AddImages : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "BikePhotos");

        migrationBuilder.DropTable(
            name: "GadgetPhotos");

        migrationBuilder.CreateTable(
            name: "Images",
            columns: table => new
            {
                Id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                UserId = table.Column<int>(type: "integer", nullable: false),
                BikeId = table.Column<int>(type: "integer", nullable: true),
                GadgetId = table.Column<int>(type: "integer", nullable: true),
                Uid = table.Column<Guid>(type: "uuid", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                ModifiedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Images", x => x.Id);
                table.CheckConstraint("CK_Images_OneOwner", "(\"BikeId\" IS NULL) <> (\"GadgetId\" IS NULL)");
                table.ForeignKey(
                    name: "FK_Images_Bikes_BikeId",
                    column: x => x.BikeId,
                    principalTable: "Bikes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Images_Gadgets_GadgetId",
                    column: x => x.GadgetId,
                    principalTable: "Gadgets",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_Images_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "ImageVariants",
            columns: table => new
            {
                ImageId = table.Column<int>(type: "integer", nullable: false),
                Size = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                UserId = table.Column<int>(type: "integer", nullable: false),
                Data = table.Column<byte[]>(type: "bytea", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ImageVariants", x => new { x.ImageId, x.Size });
                table.ForeignKey(
                    name: "FK_ImageVariants_Images_ImageId",
                    column: x => x.ImageId,
                    principalTable: "Images",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Images_BikeId",
            table: "Images",
            column: "BikeId",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Images_GadgetId",
            table: "Images",
            column: "GadgetId",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Images_Uid",
            table: "Images",
            column: "Uid",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Images_UserId",
            table: "Images",
            column: "UserId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "ImageVariants");

        migrationBuilder.DropTable(
            name: "Images");

        migrationBuilder.CreateTable(
            name: "BikePhotos",
            columns: table => new
            {
                BikeId = table.Column<int>(type: "integer", nullable: false),
                ContentType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                Data = table.Column<byte[]>(type: "bytea", nullable: false),
                UserId = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_BikePhotos", x => x.BikeId);
                table.ForeignKey(
                    name: "FK_BikePhotos_Bikes_BikeId",
                    column: x => x.BikeId,
                    principalTable: "Bikes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_BikePhotos_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "GadgetPhotos",
            columns: table => new
            {
                GadgetId = table.Column<int>(type: "integer", nullable: false),
                ContentType = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                Data = table.Column<byte[]>(type: "bytea", nullable: false),
                UserId = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_GadgetPhotos", x => x.GadgetId);
                table.ForeignKey(
                    name: "FK_GadgetPhotos_Gadgets_GadgetId",
                    column: x => x.GadgetId,
                    principalTable: "Gadgets",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_GadgetPhotos_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_BikePhotos_UserId",
            table: "BikePhotos",
            column: "UserId");

        migrationBuilder.CreateIndex(
            name: "IX_GadgetPhotos_UserId",
            table: "GadgetPhotos",
            column: "UserId");
    }
}
