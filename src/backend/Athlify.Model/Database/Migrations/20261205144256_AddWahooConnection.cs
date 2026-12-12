using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Athlify.Model.Database.Migrations
{
    /// <inheritdoc />
    public partial class AddWahooConnection : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "StravaConnections");

            migrationBuilder.DropIndex(
                name: "IX_Vehicles_UserId_StravaGearId",
                table: "Vehicles");

            migrationBuilder.DropIndex(
                name: "IX_Activities_UserId_StravaActivityId",
                table: "Activities");

            migrationBuilder.DropColumn(
                name: "StravaGearId",
                table: "Vehicles");

            migrationBuilder.RenameColumn(
                name: "StravaActivityId",
                table: "Activities",
                newName: "WahooWorkoutId");

            migrationBuilder.CreateTable(
                name: "WahooConnections",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    WahooUserId = table.Column<long>(type: "bigint", nullable: false),
                    AccessToken = table.Column<string>(type: "text", nullable: false),
                    RefreshToken = table.Column<string>(type: "text", nullable: false),
                    TokenExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LastSyncAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    LastSyncStatus = table.Column<string>(type: "text", nullable: false),
                    LastSyncError = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: true),
                    Uid = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ModifiedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WahooConnections", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WahooConnections_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "WahooCredentials",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    ClientId = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    ClientSecret = table.Column<string>(type: "text", nullable: false),
                    Uid = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ModifiedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WahooCredentials", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WahooCredentials_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Vehicles_UserId",
                table: "Vehicles",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Activities_UserId_WahooWorkoutId",
                table: "Activities",
                columns: new[] { "UserId", "WahooWorkoutId" },
                unique: true,
                filter: "\"WahooWorkoutId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_WahooConnections_Uid",
                table: "WahooConnections",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WahooConnections_UserId",
                table: "WahooConnections",
                column: "UserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WahooConnections_WahooUserId",
                table: "WahooConnections",
                column: "WahooUserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WahooCredentials_Uid",
                table: "WahooCredentials",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WahooCredentials_UserId",
                table: "WahooCredentials",
                column: "UserId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WahooConnections");

            migrationBuilder.DropTable(
                name: "WahooCredentials");

            migrationBuilder.DropIndex(
                name: "IX_Vehicles_UserId",
                table: "Vehicles");

            migrationBuilder.DropIndex(
                name: "IX_Activities_UserId_WahooWorkoutId",
                table: "Activities");

            migrationBuilder.RenameColumn(
                name: "WahooWorkoutId",
                table: "Activities",
                newName: "StravaActivityId");

            migrationBuilder.AddColumn<string>(
                name: "StravaGearId",
                table: "Vehicles",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "StravaConnections",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AccessToken = table.Column<string>(type: "text", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LastSyncAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    LastSyncError = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    LastSyncStatus = table.Column<string>(type: "text", nullable: false),
                    ModifiedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RefreshToken = table.Column<string>(type: "text", nullable: false),
                    Scope = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    StravaAthleteId = table.Column<long>(type: "bigint", nullable: false),
                    TokenExpiresAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Uid = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StravaConnections", x => x.Id);
                    table.ForeignKey(
                        name: "FK_StravaConnections_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Vehicles_UserId_StravaGearId",
                table: "Vehicles",
                columns: new[] { "UserId", "StravaGearId" },
                unique: true,
                filter: "\"StravaGearId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Activities_UserId_StravaActivityId",
                table: "Activities",
                columns: new[] { "UserId", "StravaActivityId" },
                unique: true,
                filter: "\"StravaActivityId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_StravaConnections_StravaAthleteId",
                table: "StravaConnections",
                column: "StravaAthleteId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_StravaConnections_Uid",
                table: "StravaConnections",
                column: "Uid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_StravaConnections_UserId",
                table: "StravaConnections",
                column: "UserId",
                unique: true);
        }
    }
}
