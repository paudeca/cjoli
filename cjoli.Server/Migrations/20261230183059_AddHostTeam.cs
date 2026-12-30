using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace cjoli.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddHostTeam : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "HostTeamId",
                table: "Tourneys",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Tourneys_HostTeamId",
                table: "Tourneys",
                column: "HostTeamId");

            migrationBuilder.AddForeignKey(
                name: "FK_Tourneys_Team_HostTeamId",
                table: "Tourneys",
                column: "HostTeamId",
                principalTable: "Team",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Tourneys_Team_HostTeamId",
                table: "Tourneys");

            migrationBuilder.DropIndex(
                name: "IX_Tourneys_HostTeamId",
                table: "Tourneys");

            migrationBuilder.DropColumn(
                name: "HostTeamId",
                table: "Tourneys");
        }
    }
}
