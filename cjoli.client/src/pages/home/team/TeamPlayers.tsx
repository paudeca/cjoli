import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import { useUser } from "../../../hooks/useUser";
import { Team } from "../../../models";
import { getHistoryStats, getPlayerStats } from "../../match/matchSheet";
import { useRoster } from "../../match/useRoster";
import PlayerDetails from "../../team/PlayerDetails";
import { PlayerStat, sortPlayers } from "../../team/players";
import { usePlayerHistory } from "../../team/usePlayerHistory";
import { useTeamEvents } from "../../team/useTeamEvents";
import ModeScoreSelect from "./ModeScoreSelect";
import TeamRoster from "./TeamRoster";

const usePlayerStats = (team: Team) => {
  const { tourney, modeScore } = useCJoli();
  const getTeamRoster = useRoster();
  const events = useTeamEvents(team);
  const isHistory = modeScore == "season" || modeScore == "allTime";
  const history = usePlayerHistory(team, isHistory);
  if (isHistory) {
    return getHistoryStats(
      team.roster ?? [],
      history.filter(
        ({ season }) => modeScore == "allTime" || season == tourney?.season,
      ),
    );
  }
  return getPlayerStats(getTeamRoster(team), events);
};

const StatsTable = ({ team }: { team: Team }) => {
  const { t } = useTranslation();
  const [sort, setSort] = useState<PlayerStat>("points");

  const players = sortPlayers(usePlayerStats(team), sort);
  const columns = [
    { id: "goals", label: t("team.players.goals", "Goals") },
    { id: "assists", label: t("team.players.assists", "Assists") },
    { id: "points", label: t("team.players.points", "Points") },
    { id: "penalties", label: t("team.players.penalties", "Penalties") },
  ] as const;

  if (players.length == 0) {
    return (
      <p className="py-4 text-center text-gray-600">
        <Trans i18nKey="team.players.empty">
          No player in the match sheets yet
        </Trans>
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="cj-table text-sm">
        <thead>
          <tr>
            <th>#</th>
            <th>
              <Trans i18nKey="team.players.player">Player</Trans>
            </th>
            {columns.map(({ id, label }) => (
              <th
                key={id}
                aria-sort={sort == id ? "descending" : undefined}
                className={sort == id ? "cj-focus" : ""}
              >
                <button
                  type="button"
                  className="min-h-8 w-full cursor-pointer"
                  onClick={() => setSort(id)}
                >
                  {label}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {players.map((player) => (
            <tr
              key={player.playerId ?? `#${player.number}`}
              data-testid={`player-${player.number}`}
            >
              <td>{player.number}</td>
              <td>
                <PlayerDetails
                  team={team}
                  player={player}
                  label={player.name || "-"}
                />
              </td>
              {columns.map(({ id }) => (
                <td key={id} className={sort == id ? "cj-focus" : ""}>
                  {player[id]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const TeamPlayers = ({ team }: { team: Team }) => {
  const { isAdmin, linkTeamIds } = useUser();
  return (
    <>
      <ModeScoreSelect className="mb-4 w-full md:w-80" />
      <StatsTable team={team} />
      {(isAdmin || linkTeamIds.includes(team.id)) && <TeamRoster team={team} />}
    </>
  );
};

export default TeamPlayers;
