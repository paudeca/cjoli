import { useTranslation } from "react-i18next";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import { BetTeam } from "../../models/Bet";
import { addRanks, formatRank } from "./players";
import RankTable from "./RankTable";

type RankedTeam = BetTeam & { rank: number };

// the teams, with the points of their players
const RankTableBetTeam = () => {
  const { ranking } = useCJoli();
  const { userConfig } = useUser();
  const { t, i18n } = useTranslation();
  const teams = addRanks(
    ranking!.scores.bet.teams,
    (a, b) => a.score == b.score,
  );
  if (teams.length == 0) return null;

  const columns = [
    {
      id: "rank",
      label: "#",
      value: ({ rank }: RankedTeam) => formatRank(rank),
      width: "10%",
    },
    {
      id: "team",
      label: t("rank.team", "Team"),
      value: ({ teamId }: RankedTeam) => (
        <div className="text-left">
          <TeamName teamId={teamId} hideFavorite />
        </div>
      ),
      width: "50%",
    },
    {
      id: "players",
      label: t("forecast.playerCount", "Players"),
      value: ({ players }: RankedTeam) => players,
      width: "20%",
    },
    {
      id: "score",
      label: t("forecast.total", "Points"),
      value: ({ score }: RankedTeam) => score.toLocaleString(i18n.language),
      focus: true,
      width: "20%",
    },
  ];
  return (
    <div className="mt-3">
      <RankTable<RankedTeam>
        title={t("forecast.teams", "Ranking of the teams")}
        columns={columns}
        datas={teams}
        isMine={({ teamId }) => teamId == userConfig.favoriteTeamId}
      >
        <p className="mt-2 text-sm text-gray-600">
          {t(
            "forecast.teamsHelp",
            "Average of the 3 best players of each team",
          )}
        </p>
      </RankTable>
    </div>
  );
};

export default RankTableBetTeam;
