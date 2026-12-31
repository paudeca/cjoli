import { Trans } from "react-i18next";
import ScoreBadge from "../../components/ScoreBadge";
import SimulatedScore from "../../components/SimulatedScore";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { usePlace } from "../../hooks/usePlace";
import { Match } from "../../models";
import { getTeamPath, toSimulated } from "./simulation";

const PathMatch = ({
  match,
  label,
  teamId,
}: {
  match: Match;
  label?: string;
  teamId: number;
}) => {
  const { findTeam } = useCJoli();
  const isA = findTeam({ positionId: match.positionIdA })?.id == teamId;
  const score = toSimulated(match);
  // my team first
  const modes = isA ? (["A", "B"] as const) : (["B", "A"] as const);
  return (
    <li className="flex items-center gap-1 border-t border-border py-1">
      <div className="min-w-0 flex-1">
        <span className="block text-sm text-gray-600">{label}</span>
        <TeamName
          positionId={isA ? match.positionIdB : match.positionIdA}
          hideFavorite
        />
      </div>
      {score.done &&
        modes.map((mode) =>
          match.done ? (
            <ScoreBadge key={mode} match={match} mode={mode} />
          ) : (
            <SimulatedScore
              key={mode}
              score={mode == "A" ? score.scoreA : score.scoreB}
            />
          ),
        )}
    </li>
  );
};

// the simulated tourney of my team, from the first group to its last match
const TeamPath = ({ teamId }: { teamId: number }) => {
  const { ranking } = useCJoli();
  const getPlaceName = usePlace();
  if (!ranking) return null;
  return (
    <div className="mt-3" data-testid="teamPath">
      <h3 className="font-bold">
        <Trans i18nKey="simulation.path">Path of my team</Trans>
      </h3>
      <ul>
        {getTeamPath(ranking, teamId).map(({ squad, rank, match }) =>
          match ? (
            <PathMatch
              key={match.id}
              match={match}
              label={match.name || squad.name}
              teamId={teamId}
            />
          ) : (
            <li
              key={squad.id}
              className="flex min-h-10 items-center justify-between border-t border-border"
            >
              {squad.name}
              <b>{getPlaceName(rank ?? 0)}</b>
            </li>
          ),
        )}
      </ul>
    </div>
  );
};

export default TeamPath;
