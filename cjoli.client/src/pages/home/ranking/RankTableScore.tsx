import { useTranslation } from "react-i18next";
import { ChevronDown } from "react-bootstrap-icons";
import SimulationIcon from "../../../components/SimulationIcon";
import TeamName, { FavoriteButton } from "../../../components/TeamName";
import { useCJoli } from "../../../hooks/useCJoli";
import useScreenSize from "../../../hooks/useScreenSize";
import { Match, Phase, Score, Squad } from "../../../models";
import PenaltyIcon from "../../../components/PenaltyIcon";
import useUid from "../../../hooks/useUid";
import { memo, useState } from "react";
import * as cjoliService from "../../../services/cjoliService";
import InfoButton from "./InfoButton";
import ButtonTeam from "../../../components/ButtonTeam";
import { useUser } from "../../../hooks/useUser";
import { MOBILE_STATS, useStats } from "./stats";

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
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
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

  if (isMobile) {
    return (
      <>
        <tr>
          <td>{score.rank}</td>
          <td>
            <div className="flex items-center">
              <button
                type="button"
                aria-expanded={open}
                aria-label={`${t("rank.details", "Details")} ${simulation.title.split(" - ").slice(1).join(" - ")}`}
                className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-1"
                onClick={() => setOpen(!open)}
              >
                <ChevronDown
                  size={12}
                  className={`shrink-0 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}
                />
                <TeamName positionId={score.positionId} hideFavorite />
              </button>
              {badges}
              {!isCastPage && team && <ButtonTeam team={team} />}
            </div>
          </td>
          <td className="cj-focus">{score.total}</td>
          {stats
            .filter((s) => MOBILE_STATS.includes(s.key))
            .map((s) => (
              <td key={s.key}>{score[s.key] as number}</td>
            ))}
        </tr>
        {open && (
          <tr>
            <td colSpan={5} className="bg-white">
              <dl className="grid grid-cols-2 gap-x-6 px-2 text-left text-sm">
                {stats.map((s) => (
                  <div
                    key={s.key}
                    className="flex justify-between border-b border-separator py-1"
                  >
                    <dt>{s.info}</dt>
                    <dd className="font-bold">{score[s.key] as number}</dd>
                  </div>
                ))}
              </dl>
              {!isCastPage && (
                <div className="mt-1 flex justify-end gap-2">
                  {team && <FavoriteButton team={team} />}
                  {position && (
                    <InfoButton score={score} phase={phase} squad={squad} />
                  )}
                </div>
              )}
            </td>
          </tr>
        )}
      </>
    );
  }

  return (
    <tr>
      <td className={padding}>{score.rank}</td>
      <td className={padding}>
        <div className="flex items-center">
          <TeamName positionId={score.positionId} hideFavorite={isCastPage} />
          {badges}
          {!isCastPage && (
            <span className="ms-auto flex">
              {team && <ButtonTeam team={team} />}
              {position && (
                <InfoButton score={score} phase={phase} squad={squad} />
              )}
            </span>
          )}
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
