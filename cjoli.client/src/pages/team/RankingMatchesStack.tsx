import { useMemo } from "react";
import CJoliCard from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import { Phase, Team } from "../../models";
import RankTable from "../home/ranking/RankTable";
import { useCJoli } from "../../hooks/useCJoli";
import MatchCard from "./MatchCard";

interface RankingMatchesStackProps {
  phase: Phase;
  team: Team;
}

const RankingMatchesStack = ({ phase, team }: RankingMatchesStackProps) => {
  const { matches, isTeamInMatch } = useCJoli();
  const filterMatches = useMemo(() => {
    const data = matches.filter(
      (m) => m.phaseId == phase.id && isTeamInMatch(team.id, m),
    );
    data.sort((a, b) => (a.time > b.time ? 1 : -1));
    return data;
  }, [isTeamInMatch, matches, phase.id, team.id]);
  return (
    <CJoliSection data-testid="ranking">
      <CJoliCard>
        <RankTable phase={phase} displayPhase={false} />
        <div className="grid gap-3 p-2 md:grid-cols-2 md:p-4 lg:grid-cols-3">
          {filterMatches.map((m) => (
            <MatchCard key={m.id} match={m} />
          ))}
        </div>
      </CJoliCard>
    </CJoliSection>
  );
};

export default RankingMatchesStack;
