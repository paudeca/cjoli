import { Button } from "@heroui/react";
import { useState } from "react";
import { ArrowLeft } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import CJoliCard from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import CJoliTabs from "../../components/CJoliTabs";
import { useModal } from "../../hooks/useModal";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import TeamModal from "../../modals/TeamModal";
import { Team } from "../../models";
import TeamPlayers from "../home/team/TeamPlayers";
import TeamRadar from "../home/team/TeamRadar";
import LinkScores from "./LinkScores";
import TeamComparison from "./TeamComparison";
import TeamFilters from "./TeamFilters";
import TeamHeader from "./TeamHeader";
import TeamMatches from "./TeamMatches";
import TeamStats from "./TeamStats";
import TeamTourneys from "./TeamTourneys";
import { useTeamEvents } from "./useTeamEvents";

const Statistics = ({ team }: { team: Team }) => {
  const [teamB, setTeamB] = useState<Team>();
  return (
    <>
      <TeamFilters team={team} onChangeTeam={setTeamB} />
      <div className="mt-4 flex flex-col items-center gap-4 lg:flex-row lg:items-start">
        {teamB ? (
          <>
            <TeamRadar team={team} teamB={teamB} />
            <TeamComparison team={team} teamB={teamB} />
          </>
        ) : (
          <TeamStats team={team} />
        )}
      </div>
    </>
  );
};

const useHasPlayers = (team: Team) => {
  const { isAdmin, linkTeamIds } = useUser();
  const events = useTeamEvents(team);
  return (
    !!team.roster?.length ||
    !!team.datas?.players ||
    events.some((e) => typeof e.player == "number") ||
    // they can enter them
    isAdmin ||
    linkTeamIds.includes(team.id)
  );
};

const TeamView = ({ team }: { team: Team }) => {
  const uid = useUid();
  const { t } = useTranslation();
  const { setShow: showTeam } = useModal("team");
  const { isRootAdmin } = useUser();
  const navigate = useNavigate();
  const hasPlayers = useHasPlayers(team);
  const [selected, setSelected] = useState("matches");
  // only the statistics out of a tourney
  const active = !uid
    ? "stats"
    : selected == "players" && !hasPlayers
      ? "matches"
      : selected;

  return (
    <CJoliSection data-testid="team">
      <CJoliCard className="mb-3">
        <TeamHeader team={team} />
      </CJoliCard>
      {uid && <LinkScores team={team} />}
      {uid && (
        <CJoliTabs
          tabs={[
            { id: "matches", label: t("team.tab.matches", "Matches") },
            { id: "stats", label: t("team.tab.stats", "Statistics") },
            ...(hasPlayers
              ? [{ id: "players", label: t("team.tab.players", "Players") }]
              : []),
          ]}
          active={active}
          onSelect={setSelected}
        />
      )}
      <CJoliCard className="p-3 md:p-4">
        {active == "matches" && <TeamMatches team={team} />}
        {active == "stats" && <Statistics team={team} />}
        {active == "players" && <TeamPlayers team={team} />}
        {uid && (
          <div className="mt-4 flex justify-between">
            <Button variant="outline" onPress={() => navigate(-1)}>
              <ArrowLeft /> <Trans i18nKey="button.back">Back</Trans>
            </Button>
            {isRootAdmin && (
              <Button onPress={() => showTeam(true)}>
                <Trans i18nKey="button.edit">Edit</Trans>
              </Button>
            )}
          </div>
        )}
      </CJoliCard>
      {!uid && <TeamTourneys team={team} />}
      <TeamModal team={team} />
    </CJoliSection>
  );
};

export default TeamView;
