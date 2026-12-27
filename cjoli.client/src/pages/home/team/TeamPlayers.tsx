import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import { Team } from "../../../models";
import { getPlayerStats, parsePlayers } from "../../match/matchSheet";

const TeamPlayers = ({ team }: { team: Team }) => {
  const { matches, findTeam } = useCJoli();
  const { t } = useTranslation();
  const [sort, setSort] = useState<
    "goals" | "assists" | "points" | "penalties"
  >("points");

  const events = matches.flatMap((match) =>
    (match.matchEvents ?? []).filter(
      ({ team: side }) =>
        side &&
        findTeam({
          positionId: side == "A" ? match.positionIdA : match.positionIdB,
        })?.id == team.id,
    ),
  );
  const players = getPlayerStats(
    parsePlayers(team.datas?.players),
    events,
  ).sort(
    (a, b) =>
      b[sort] - a[sort] ||
      b.points - a.points ||
      b.goals - a.goals ||
      a.number - b.number,
  );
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
            <tr key={player.number} data-testid={`player-${player.number}`}>
              <td>{player.number}</td>
              <td>{player.name || "-"}</td>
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

export default TeamPlayers;
