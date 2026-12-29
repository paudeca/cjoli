import { useQuery } from "@tanstack/react-query";
import { Trans } from "react-i18next";
import { Navigate } from "react-router-dom";
import CJoliCard, { CJoliTitle } from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import Loading from "../components/Loading";
import TeamName from "../components/TeamName";
import { useApi } from "../hooks/useApi";
import { useCJoli } from "../hooks/useCJoli";
import useUid, { usePath } from "../hooks/useUid";
import { useUser } from "../hooks/useUser";

// the page of the favorite team, else the choice of this team
const MyTeamPage = () => {
  const { tourney } = useCJoli("team");
  const { userConfig, saveFavoriteTeam } = useUser();
  const { getRanking } = useApi();
  const path = usePath();
  const { isLoading } = useQuery(getRanking(useUid()));
  const teams = tourney?.teams ?? [];
  const team = teams.find(({ id }) => id == userConfig.favoriteTeamId);
  if (team) return <Navigate to={`${path}team/${team.id}`} replace />;
  return (
    <Loading ready={!isLoading}>
      <CJoliSection>
        <CJoliCard className="p-3">
          <CJoliTitle className="mb-2">
            <Trans i18nKey="team.choose">Choose your team</Trans>
          </CJoliTitle>
          <ul className="divide-y divide-separator">
            {teams.map((team) => (
              <li key={team.id}>
                <button
                  type="button"
                  className="flex min-h-12 w-full cursor-pointer items-center hover:bg-black/5"
                  onClick={() => saveFavoriteTeam(team.id)}
                >
                  <TeamName team={team} hideFavorite />
                </button>
              </li>
            ))}
          </ul>
        </CJoliCard>
      </CJoliSection>
    </Loading>
  );
};

export default MyTeamPage;
