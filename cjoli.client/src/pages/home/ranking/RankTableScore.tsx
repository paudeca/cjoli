import { useTranslation } from "react-i18next";
import SimulationIcon from "../../../components/SimulationIcon";
import TeamName, { FavoriteButton } from "../../../components/TeamName";
import { useCJoli } from "../../../hooks/useCJoli";
import useScreenSize from "../../../hooks/useScreenSize";
import { Match, Phase, Score, Squad } from "../../../models";
import PenaltyIcon from "../../../components/PenaltyIcon";
import CJoliTooltip from "../../../components/CJoliTooltip";
import useUid from "../../../hooks/useUid";
import { memo } from "react";
import * as cjoliService from "../../../services/cjoliService";
import InfoButton from "./InfoButton";
import ButtonTeam from "../../../components/ButtonTeam";
import { useUser } from "../../../hooks/useUser";
import { useStats } from "./stats";

interface RankTableScoreProps {
  score: Score;
  phase: Phase;
  squad?: Squad;
}

const useSimulation = ({ score, phase, squad }: RankTableScoreProps) => {
  const { getTeamInfo, loadRanking } = useCJoli();
  const { userConfig } = useUser();
  const { t } = useTranslation();
  const uid = useUid();
  const matches: Match[] =
    squad?.matches ?? phase.squads.flatMap((s) => s.matches);
  const ids = matches
    .filter(
      (m) =>
        m.userMatch &&
        !m.done &&
        userConfig.useCustomEstimate &&
        (m.positionIdA == score.positionId ||
          m.positionIdB == score.positionId),
    )
    .map((m) => m.userMatch!.id);

  return {
    show: ids.length > 0,
    title: `${t("rank.simulation", "Simulation")} - ${getTeamInfo(score.positionId).name}`,
    onRemove: async () =>
      loadRanking(await cjoliService.clearSimulations(uid, ids)),
  };
};

const RankTableScore = ({ score, phase, squad }: RankTableScoreProps) => {
  const { tourney, findTeam, getPosition, isCastPage, isXl, classNamesCast } =
    useCJoli();
  const { isMobile } = useScreenSize();
  const simulation = useSimulation({ score, phase, squad });
  const stats = useStats(tourney);

  const position = getPosition(score.positionId);
  const team = findTeam(score);
  const { padding } = classNamesCast;
  const badges = (
    <>
      <SimulationIcon {...simulation} />
      {position && <PenaltyIcon positionId={score.positionId} />}
    </>
  );

  const buttons = !isCastPage && (
    // narrower on mobile to leave room for the name
    <span className="ms-auto flex max-md:[&>button]:w-8">
      {team && (
        <>
          <FavoriteButton team={team} />
          <ButtonTeam team={team} />
        </>
      )}
      {position && <InfoButton score={score} phase={phase} squad={squad} />}
    </span>
  );

  if (isMobile) {
    return (
      <>
        <tr>
          <td rowSpan={2}>{score.rank}</td>
          <td>
            <div className="flex items-center">
              <TeamName positionId={score.positionId} hideFavorite />
              {badges}
              {buttons}
            </div>
          </td>
          <td rowSpan={2} className="cj-focus">
            {score.total}
          </td>
        </tr>
        <tr>
          <td>
            <div className="flex flex-wrap justify-between gap-x-1 text-xs">
              {stats.map((s) => (
                <CJoliTooltip key={s.key} info={s.info}>
                  {s.label}:{score[s.key] as number}
                </CJoliTooltip>
              ))}
            </div>
          </td>
        </tr>
      </>
    );
  }

  return (
    <tr>
      <td className={padding}>{score.rank}</td>
      <td className={padding}>
        <div className="flex items-center">
          <TeamName positionId={score.positionId} hideFavorite />
          {badges}
          {buttons}
        </div>
      </td>
      <td className={`cj-focus ${padding ?? ""}`}>{score.total}</td>
      {stats
        .filter((s) => !isXl || !s.hideXl)
        .map((s) => (
          <td key={s.key} className={padding}>
            {score[s.key] as number}
          </td>
        ))}
    </tr>
  );
};

const RankTableScoreMemo = memo(RankTableScore);

export default RankTableScoreMemo;
