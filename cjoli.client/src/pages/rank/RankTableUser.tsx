import { useTranslation } from "react-i18next";
import { Robot } from "react-bootstrap-icons";
import CJoliCard from "../../components/CJoliCard";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import { BetScore } from "../../models/BetScore";
import { formatRank, getPlayers } from "./players";
import RankTable from "./RankTable";

type Player = BetScore & { rank: number };

const usePerfect = () => {
  const { t } = useTranslation();
  return (count: number) =>
    t("forecast.perfect", {
      count,
      defaultValue_one: "{{count}} exact score",
      defaultValue_other: "{{count}} exact scores",
    });
};

// stays on the screen in a long ranking
const MyPlace = ({ player, total }: { player: Player; total: number }) => {
  const { t } = useTranslation();
  const getPerfect = usePerfect();
  return (
    <CJoliCard className="sticky top-16 z-20 mb-3 flex items-center gap-3 p-3 shadow-lg md:top-20">
      <span className="text-2xl font-bold">{formatRank(player.rank)}</span>
      <span className="min-w-0 grow">
        <b className="block">{t("forecast.myPlace", "My place")}</b>
        <span className="text-sm text-gray-600">
          {player.rank} / {total} · {getPerfect(player.perfect)}
        </span>
      </span>
      <b className="text-xl whitespace-nowrap">
        {t("forecast.points", {
          count: player.score,
          defaultValue_one: "{{count}} point",
          defaultValue_other: "{{count}} points",
        })}
      </b>
    </CJoliCard>
  );
};

const RankTableUser = () => {
  const { ranking, tourney, getTeam } = useCJoli();
  const { user } = useUser();
  const { t } = useTranslation();

  const { scores, users } = ranking!.scores.bet;
  const players = getPlayers(ranking);
  const mine = players.find((p) => p.userId == user?.id);
  // the robot is at its place by points, without taking a rank
  const rows = scores.map(
    (s) => players.find((p) => p.userId == s.userId) ?? { ...s, rank: 0 },
  );

  const renderPlayer = ({ userId }: Player) => {
    if (!userId) {
      return (
        <div className="text-left font-semibold">
          {t("forecast.robot", "The robot")}
        </div>
      );
    }
    const player = users.find((u) => u.id == userId);
    const teamId = player?.configs?.find(
      (c) => c.tourneyId == tourney?.id,
    )?.favoriteTeamId;
    const team = teamId ? getTeam(teamId) : undefined;
    return (
      <div className="flex flex-col items-start text-left">
        <span className="font-semibold break-all">{player?.login}</span>
        {team && (
          <TeamName
            team={team}
            hideFavorite
            className="text-sm font-normal text-gray-600"
          />
        )}
      </div>
    );
  };

  const columns = [
    {
      id: "rank",
      label: "#",
      value: ({ rank }: Player) =>
        rank ? formatRank(rank) : <Robot className="mx-auto" size={20} />,
      width: "10%",
    },
    {
      id: "user",
      label: t("forecast.player", "Player"),
      value: renderPlayer,
      width: "50%",
    },
    {
      id: "perfect",
      label: t("forecast.perfects", "Exact scores"),
      value: ({ perfect }: Player) => perfect,
      width: "20%",
    },
    {
      id: "score",
      label: t("forecast.total", "Points"),
      value: ({ score }: Player) => score,
      focus: true,
      width: "20%",
    },
  ];

  return (
    <>
      {mine && <MyPlace player={mine} total={players.length} />}
      <RankTable<Player>
        title={t("forecast.players", "Ranking of the players")}
        columns={columns}
        datas={rows}
        isMine={(player) => player == mine}
      />
    </>
  );
};

export default RankTableUser;
