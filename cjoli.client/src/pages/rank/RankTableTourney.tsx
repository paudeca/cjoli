import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import ButtonTeam from "../../components/ButtonTeam";
import TeamName, { FavoriteButton } from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { useSimulation } from "../../hooks/useSimulation";
import { Rank } from "../../models";
import { getPlace, Place } from "./places";
import RankTable from "./RankTable";

const MEDALS = ["🏆", "🥈", "🥉"];

type RankPlace = Place & { rank: Rank };

// the match which gives the place: "Final · Sun 3:00 PM"
const NextPlace = ({ rank, match }: RankPlace) => {
  const { getSquad } = useCJoli();
  const { t } = useTranslation();
  if (!match) return <div className="text-left">{rank.name ?? "-"}</div>;
  const squad = getSquad(match.squadId);
  const isFinal =
    rank.order <= 2 && (squad?.type == "Bracket" || squad?.matches.length == 1);
  return (
    <div className="flex min-h-8 items-center text-left text-gray-600">
      {isFinal ? t("rank.final", "Final") : match.name || squad?.name}
      {" · "}
      {dayjs(match.time).format("ddd LT")}
    </div>
  );
};

const RankTeam = (place: RankPlace) => {
  const { findTeam } = useCJoli();
  const { t } = useTranslation();
  const { rank, match, positionId } = place;
  if (!positionId) return <NextPlace {...place} />;
  const team = findTeam({ positionId });
  const isWinner = rank.order == 1;
  const isShootout =
    match?.scoreA == match?.scoreB && (match?.winnerA || match?.winnerB);
  return (
    <div className="flex items-center justify-between">
      <div className="min-w-0">
        <TeamName
          positionId={positionId}
          defaultName={rank.name}
          hideFavorite
          className={isWinner ? "text-xl font-bold" : ""}
        />
        {isWinner && isShootout && (
          <div className="text-left text-sm text-gray-600">
            {t("rank.shootout", "Winner after the penalty shootout")}
          </div>
        )}
      </div>
      {team && (
        <span className="flex">
          <FavoriteButton team={team} />
          <ButtonTeam team={team} />
        </span>
      )}
    </div>
  );
};

const RankTableTourney = () => {
  const { ranking, getRankPosition } = useCJoli();
  const { t } = useTranslation();
  const { isOn } = useSimulation();

  const columns = [
    {
      id: "rank",
      label: "#",
      value: ({ rank, positionId }: RankPlace) => (
        <span className={rank.order == 1 && positionId ? "text-2xl" : ""}>
          {(positionId && MEDALS[rank.order - 1]) || rank.order}
        </span>
      ),
      width: "10%",
    },
    {
      id: "team",
      label: t("rank.team", "Team"),
      value: (place: RankPlace) => <RankTeam {...place} />,
      width: "30%",
    },
  ];
  const datas = (ranking?.tourney.ranks ?? []).map((rank) => {
    const place = getPlace(rank, ranking!);
    return {
      rank,
      ...place,
      // the simulation also plays the finals
      positionId:
        place.positionId ?? (isOn ? getRankPosition(rank) : undefined),
    };
  });

  return (
    <RankTable<RankPlace>
      title={t("rank.finalRanking", "Final ranking")}
      columns={columns}
      datas={datas}
    />
  );
};

export default RankTableTourney;
