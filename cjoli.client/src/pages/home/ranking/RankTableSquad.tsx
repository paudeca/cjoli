import { Match, Phase, Score, Squad } from "../../../models";
import SimulationIcon from "../../../components/SimulationIcon";
import CJoliTooltip from "../../../components/CJoliTooltip";
import { Trans, useTranslation } from "react-i18next";
import { useCJoli } from "../../../hooks/useCJoli";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftSquareFill,
  ArrowRightSquareFill,
  ChevronDown,
  ChevronUp,
} from "react-bootstrap-icons";
import useUid, { usePath } from "../../../hooks/useUid";
import useScreenSize from "../../../hooks/useScreenSize";
import * as cjoliService from "../../../services/cjoliService";
import RankTableScore from "./RankTableScore";
import { useUser } from "../../../hooks/useUser";
import { CJoliTitle } from "../../../components/CJoliCard";
import IconButton from "../../../components/IconButton";
import { COMPACT_STATS, useStats } from "./stats";
import { useState } from "react";
import { Button } from "@heroui/react";

interface RankTableSquadProps {
  phase: Phase;
  squad?: Squad;
  squads: Squad[];
}

const TableHeader = () => {
  const { tourney, classNamesCast, isXl } = useCJoli();
  const { isMobile } = useScreenSize();
  const { t } = useTranslation();
  // on mobile, the others are shown on demand under the name of the team
  const stats = useStats(tourney).filter((s) =>
    isMobile ? COMPACT_STATS.includes(s.key) : !isXl || !s.hideXl,
  );
  const { padding } = classNamesCast;
  const points = (
    <th className={`cj-focus w-11 ${padding ?? ""}`}>
      <CJoliTooltip info={t("rank.total", "Points")}>PTS</CJoliTooltip>
    </th>
  );
  return (
    <thead>
      <tr>
        <th className={`${isMobile ? "w-7" : "w-9"} ${padding ?? ""}`}>#</th>
        <th className={isMobile ? "" : `w-1/2 ${padding ?? ""}`}>
          <Trans i18nKey="rank.team">Team</Trans>
        </th>
        {!isMobile && points}
        {stats.map((s) => (
          <th
            key={s.key}
            className={isMobile ? "w-7" : `w-10 ${padding ?? ""}`}
          >
            <CJoliTooltip info={s.info}>{s.label}</CJoliTooltip>
          </th>
        ))}
        {isMobile && points}
      </tr>
    </thead>
  );
};

const RankTableSquad = ({ phase, squad, squads }: RankTableSquadProps) => {
  const { tourney, ranking, loadRanking, isCastPage, classNamesCast } =
    useCJoli();
  const { squadId } = useParams();
  const navigate = useNavigate();
  const uid = useUid();
  const path = usePath();
  const { isMobile } = useScreenSize();
  const { t } = useTranslation();
  const { userConfig } = useUser();
  const [showAll, setShowAll] = useState(false);

  if (!tourney) {
    return null;
  }

  const datas: Score[] =
    (squad
      ? ranking?.scores.scoreSquads.find((s) => s.squadId == squad.id)?.scores
      : ranking?.scores.scorePhases[phase.id]) ?? [];
  const matches: Match[] =
    squad?.matches ?? phase.squads.flatMap((s) => s.matches);
  const userMatches = matches
    .filter((m) => m.userMatch && !m.done && userConfig.useCustomEstimate)
    .map((m) => m.userMatch!.id);

  const name = squad?.name ?? phase.name;

  return (
    <div className="p-2 md:p-4">
      <CJoliTitle className="mb-2">
        {squadId && !isCastPage && (
          <IconButton
            label={t("button.back", "Back")}
            onClick={() => navigate(`${path}phase/${phase.id}`)}
          >
            <ArrowLeftSquareFill size={24} />
          </IconButton>
        )}
        <span className={classNamesCast.title}>{name}</span>
        <SimulationIcon
          show={userMatches.length > 0}
          title={`${t("rank.simulation", "Simulation")} - ${name}`}
          onRemove={async () =>
            loadRanking(await cjoliService.clearSimulations(uid, userMatches))
          }
        />
        {!isCastPage && squad && !squadId && squads.length > 1 && (
          <IconButton
            label={name}
            onClick={() =>
              navigate(`${path}phase/${phase.id}/squad/${squad.id}`)
            }
          >
            <ArrowRightSquareFill size={24} />
          </IconButton>
        )}
      </CJoliTitle>
      <table
        className={`cj-table ${isMobile ? "table-fixed [&_td]:px-0.5 [&_td]:py-1" : ""} ${classNamesCast.table ?? ""}`}
      >
        <TableHeader />
        <tbody>
          {datas.map((score) => (
            <RankTableScore
              key={score.positionId}
              score={score}
              phase={phase}
              squad={squad}
              showAll={showAll}
            />
          ))}
        </tbody>
      </table>
      {isMobile && !isCastPage && (
        <Button
          variant="ghost"
          className="mt-1 w-full"
          aria-expanded={showAll}
          data-testid="allStats"
          onPress={() => setShowAll(!showAll)}
        >
          {t("ranking.allStats", "Show all the statistics")}
          {showAll ? <ChevronUp /> : <ChevronDown />}
        </Button>
      )}
    </div>
  );
};

export default RankTableSquad;
