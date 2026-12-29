import CJoliCard from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import { useCJoli } from "../../hooks/useCJoli";
import dayjs from "dayjs";
import { Team } from "../../models";
import TeamRadar from "./team/TeamRadar";
import TeamTable from "./team/TeamTable";
import { Trans } from "react-i18next";

const TeamHeader = ({ team }: { team: Team }) => {
  const { getTeamRank, getTeamLogo, getTeamName, tourney, classNamesCast } =
    useCJoli();
  return (
    <div className="flex items-center gap-4 border-b border-separator p-4">
      <img
        src={getTeamLogo(team)}
        alt=""
        className="size-20 shrink-0 object-contain md:size-24"
      />
      <div className={`min-w-0 ${classNamesCast.table ?? ""}`}>
        <h2
          className={`font-semibold text-team-title ${classNamesCast.table ?? "text-xl"}`}
        >
          {getTeamName(team)}
        </h2>
        <div className="text-gray-600">
          <Trans i18nKey="team.position">Position</Trans>:{" "}
          {getTeamRank(team)?.order ?? "-"}
        </div>
        {tourney?.config.hasYoungest && (
          <div className="text-gray-600">
            <Trans i18nKey="team.youngest">Youngest</Trans>:{" "}
            {team.youngest ? dayjs(team.youngest).format("L") : "-"}
          </div>
        )}
      </div>
    </div>
  );
};

interface TeamStackProps {
  teamId?: number;
  teamIdB?: number;
}

// a team in the slideshow, its page is TeamView
const TeamStack = ({ teamId, teamIdB }: TeamStackProps) => {
  const { getTeam, classNamesCast } = useCJoli();
  const team = teamId ? getTeam(teamId) : undefined;
  const teamB = teamIdB ? getTeam(teamIdB) : undefined;
  if (!team) {
    return null;
  }
  return (
    <CJoliSection data-testid="team">
      <CJoliCard>
        <TeamHeader team={team} />
        <div className={`p-3 md:p-4 ${classNamesCast.table ?? ""}`}>
          <div className="mt-4 flex flex-col items-center gap-4 lg:flex-row lg:items-start">
            <TeamRadar team={team} teamB={teamB} />
            <TeamTable team={team} teamB={teamB} />
          </div>
        </div>
      </CJoliCard>
    </CJoliSection>
  );
};

export default TeamStack;
