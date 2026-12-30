import dayjs from "dayjs";
import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { Rank, Score } from "../../models";
import { COMPACT_STATS, useStats } from "../home/ranking/stats";
import { Place } from "../rank/places";
import { formatRank, getPlayers } from "../rank/players";
import CastTeam from "./CastTeam";

const TABLE =
  "w-full table-fixed border-collapse text-center [&_td]:border-t [&_td]:border-separator [&_td]:py-[0.3em]";

// a short table is written larger
const getTable = (rows: unknown[]) =>
  rows.length > 6 ? TABLE : `${TABLE} text-[1.3em]`;

export const ScoreTable = ({ scores }: { scores: Score[] }) => {
  const { tourney } = useCJoli();
  const { t } = useTranslation();
  const stats = useStats(tourney).filter(({ key }) =>
    [...COMPACT_STATS, "goalDiff"].includes(key),
  );
  return (
    <table className={getTable(scores)}>
      <thead>
        <tr>
          <th className="w-[2em]">#</th>
          <th className="text-left">{t("rank.team", "Team")}</th>
          <th className="w-[2.6em]">PTS</th>
          {stats.map(({ key, label }) => (
            <th key={key} className="w-[2em] text-[0.8em]">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {scores.map((score) => (
          <tr key={score.positionId}>
            <td>{score.rank}</td>
            <td>
              <CastTeam positionId={score.positionId} />
            </td>
            <td className="font-bold text-team-title">{score.total}</td>
            {stats.map(({ key }) => (
              <td key={key}>{score[key] as number}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

export const PlayerTable = ({
  players,
}: {
  players: ReturnType<typeof getPlayers>;
}) => {
  const { ranking, tourney, getTeam, getTeamLogo } = useCJoli();
  return (
    <table className={getTable(players)}>
      <tbody>
        {players.map(({ userId, rank, score }) => {
          const player = ranking?.scores.bet.users.find((u) => u.id == userId);
          const teamId = player?.configs?.find(
            (c) => c.tourneyId == tourney?.id,
          )?.favoriteTeamId;
          const logo = teamId ? getTeamLogo(getTeam(teamId)) : undefined;
          return (
            <tr key={userId}>
              <td className="w-[3em]">{formatRank(rank)}</td>
              <td>
                <span className="flex items-center gap-[0.4em] text-left">
                  {logo && (
                    <img
                      src={logo}
                      alt=""
                      className="size-[1.5em] shrink-0 object-contain"
                    />
                  )}
                  <span className="truncate">{player?.login}</span>
                </span>
              </td>
              <td className="w-[4em] font-bold text-team-title">{score}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};

export type RankPlace = Place & { rank: Rank };

const MEDALS = ["🏆", "🥈", "🥉"];

export const PlaceTable = ({ places }: { places: RankPlace[] }) => {
  const getName = ({ rank, match, positionId }: RankPlace): ReactNode => {
    if (positionId) return <CastTeam positionId={positionId} />;
    return match ? dayjs(match.time).format("dddd LT") : (rank.name ?? "–");
  };
  return (
    <table className={getTable(places)}>
      <tbody>
        {places.map((place) => (
          <tr key={place.rank.id}>
            <td className="w-[3em]">
              {(place.positionId && MEDALS[place.rank.order - 1]) ||
                place.rank.order}
            </td>
            <td
              className={`text-left ${place.positionId ? "" : "text-gray-600"}`}
            >
              {getName(place)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
