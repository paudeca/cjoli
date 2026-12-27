import { ToggleButton } from "@heroui/react";
import CJoliCard from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import CJoliTabs from "../../components/CJoliTabs";
import RankTable from "./ranking/RankTable";
import Loading from "../../components/Loading";
import { Phase } from "../../models";
import { useCJoli } from "../../hooks/useCJoli";
import { useDay } from "../../hooks/useDay";
import { useNavigate, useParams } from "react-router-dom";
import { Element } from "react-scroll";
import { usePath } from "../../hooks/useUid";
import { ChevronBarContract, ChevronBarExpand } from "react-bootstrap-icons";
import { memo, useState } from "react";
import { Trans } from "react-i18next";

interface RankingStackProps {
  phase: Phase;
  modeCast?: boolean;
}

const RankingStack = ({ phase, modeCast }: RankingStackProps) => {
  const { phases, isCastPage } = useCJoli();
  const { selectDay } = useDay();
  const path = usePath();
  const navigate = useNavigate();
  const { phaseId, squadId } = useParams();
  const [displayPhase, setDisplayPhase] = useState(false);

  const filterPhases =
    phases?.filter(
      (phase: Phase) => !squadId || !phaseId || parseInt(phaseId) == phase.id,
    ) || [];

  const hasBracket = phase.squads.some((s) => s.type == "Bracket");
  const hasMultipleSquad = phase.squads.length > 1;

  const handleClick = (phaseId: string) => {
    selectDay("0");
    navigate(`${path}phase/${phaseId}`);
  };

  return (
    <CJoliSection data-testid="ranking">
      {!isCastPage && (
        <CJoliTabs
          tabs={filterPhases.map((p) => ({ id: `${p.id}`, label: p.name }))}
          active={`${phase.id}`}
          onSelect={handleClick}
        />
      )}
      <CJoliCard>
        <Element name="ranking">
          <Loading ready={!!phases && !!phase}>
            {!modeCast && !hasBracket && hasMultipleSquad && (
              <div className="flex justify-end px-3 pt-3">
                <ToggleButton
                  size="sm"
                  isSelected={displayPhase}
                  onChange={setDisplayPhase}
                >
                  {displayPhase ? (
                    <>
                      <ChevronBarExpand />
                      <Trans i18nKey="ranking.displaySquad">
                        Display group ranking
                      </Trans>
                    </>
                  ) : (
                    <>
                      <ChevronBarContract />
                      <Trans i18nKey="ranking.displayPhase">
                        Display phase ranking
                      </Trans>
                    </>
                  )}
                </ToggleButton>
              </div>
            )}
            <RankTable phase={phase} displayPhase={displayPhase} />
          </Loading>
        </Element>
      </CJoliCard>
    </CJoliSection>
  );
};

export const RankingStackMemo = memo(RankingStack);

export default RankingStack;
