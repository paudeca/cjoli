import { useTranslation } from "react-i18next";
import CJoliPopover from "../../components/CJoliPopover";
import { useCJoli } from "../../hooks/useCJoli";
import { Match, Team } from "../../models";
import { useRoster } from "../match/useRoster";
import { getPlayerMatches, getSeasonStats, PlayerStats } from "./players";
import { usePlayerHistory } from "./usePlayerHistory";
import { useTeamSheets } from "./useTeamEvents";

interface PlayerDetailsProps {
  team: Team;
  player: PlayerStats;
}

const Row = ({ label, stats }: { label?: string; stats: PlayerStats }) => {
  const { t } = useTranslation();
  const values = [
    { label: t("team.players.goals", "Goals"), value: stats.goals },
    { label: t("team.players.assists", "Assists"), value: stats.assists },
    { label: t("team.players.penalties", "Penalties"), value: stats.penalties },
  ];
  return (
    <div className="flex justify-between gap-3 py-1">
      <span>{label || "-"}</span>
      <span className="text-right">
        {values
          .filter(({ value }) => value > 0)
          .map(({ label, value }) => `${label} : ${value}`)
          .join(" · ")}
      </span>
    </div>
  );
};

const Details = ({ team, player }: PlayerDetailsProps) => {
  const { t } = useTranslation();
  const { findTeam, getTeamInfo } = useCJoli();
  const { playerId } = player;
  const roster = useRoster()(team);
  const sheets = useTeamSheets()(team);
  // the others are not known from one tourney to another
  const history = usePlayerHistory(team, !!playerId);
  const matches = getPlayerMatches(roster, sheets, player);
  const seasons = playerId
    ? getSeasonStats(team.roster ?? [], history, playerId)
    : [];
  const getOpponent = ({ positionIdA, positionIdB }: Match) =>
    getTeamInfo(
      findTeam({ positionId: positionIdA })?.id == team.id
        ? positionIdB
        : positionIdA,
    ).name;
  return (
    <div className="w-72 max-w-full text-sm">
      <h3 className="text-gray-600">
        {t("team.players.matches", "This tourney, match by match")}
      </h3>
      {matches.length == 0 &&
        t(
          "team.players.noEvent",
          "Nothing in the match sheets of this tourney.",
        )}
      {matches.map(({ match, stats }) => (
        <Row key={match.id} label={getOpponent(match)} stats={stats} />
      ))}
      {seasons.length > 0 && (
        <h3 className="mt-2 border-t border-separator pt-2 text-gray-600">
          {t("team.players.seasons", "By season")}
        </h3>
      )}
      {seasons.map(({ season, ...stats }) => (
        <Row key={season ?? ""} label={season} stats={stats} />
      ))}
    </div>
  );
};

// the name of a player opens what it did in each match and each season
const PlayerDetails = ({
  team,
  player,
  label,
}: PlayerDetailsProps & { label: string }) => (
  <CJoliPopover
    label={`#${player.number} ${player.name ?? ""}`.trim()}
    trigger={label}
    title={`#${player.number} ${player.name ?? ""}`}
    className="min-h-10 text-left underline underline-offset-2 md:min-h-8"
  >
    <Details team={team} player={player} />
  </CJoliPopover>
);

export default PlayerDetails;
