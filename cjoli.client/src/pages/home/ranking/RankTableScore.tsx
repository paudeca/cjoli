import { useTranslation } from "react-i18next";
import SimulationIcon from "../../../components/SimulationIcon";
import TeamName, { FavoriteButton } from "../../../components/TeamName";
import { useCJoli } from "../../../hooks/useCJoli";
import useScreenSize from "../../../hooks/useScreenSize";
import { Match, Phase, Score, Squad } from "../../../models";
import PenaltyIcon from "../../../components/PenaltyIcon";
import CJoliTooltip from "../../../components/CJoliTooltip";
import useUid, { usePath } from "../../../hooks/useUid";
import { memo, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import * as cjoliService from "../../../services/cjoliService";
import InfoButton from "./InfoButton";
import ButtonTeam from "../../../components/ButtonTeam";
import { useUser } from "../../../hooks/useUser";
import { COMPACT_STATS, useStats } from "./stats";

interface RankTableScoreProps {
  score: Score;
  phase: Phase;
  squad?: Squad;
  showAll?: boolean;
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

// one line by team, the other statistics on demand
const CompactScore = ({
  badges,
  showAll,
  ...props
}: RankTableScoreProps & { badges: ReactNode }) => {
  const { score } = props;
  const { tourney, findTeam, getPosition, isCastPage } = useCJoli();
  const { userConfig } = useUser();
  const stats = useStats(tourney);
  const navigate = useNavigate();
  const path = usePath();
  const team = findTeam(score);
  const isMine = !!team && team.id == userConfig.favoriteTeamId;
  const background = isMine ? "bg-amber-100" : "bg-white";
  const name = (
    <TeamName
      positionId={score.positionId}
      hideFavorite
      className={`text-sm leading-tight ${isMine ? "font-semibold text-team-title" : ""}`}
    />
  );
  return (
    <>
      <tr className={background}>
        <td>{score.rank}</td>
        <td>
          <div className="flex items-center">
            {team && !isCastPage ? (
              <button
                type="button"
                className="flex min-h-8 min-w-0 flex-1 cursor-pointer items-center"
                onClick={() => {
                  navigate(`${path}team/${team.id}`);
                  window.scrollTo(0, 0);
                }}
              >
                {name}
              </button>
            ) : (
              <span className="min-w-0 flex-1 text-left">{name}</span>
            )}
            {badges}
            {team && !isCastPage && (
              <span className="flex [&>button]:w-7">
                <FavoriteButton team={team} />
              </span>
            )}
          </div>
        </td>
        {stats
          .filter((s) => COMPACT_STATS.includes(s.key))
          .map((s) => (
            <td key={s.key}>{score[s.key] as number}</td>
          ))}
        <td className="cj-focus">{score.total}</td>
      </tr>
      {showAll && (
        <tr className={background}>
          <td colSpan={7}>
            <div className="flex flex-wrap items-center justify-around gap-x-1 text-xs [&>button]:h-8">
              {stats
                .filter((s) => !COMPACT_STATS.includes(s.key))
                .map((s) => (
                  <CJoliTooltip key={s.key} info={s.info}>
                    {s.label}:{score[s.key] as number}
                  </CJoliTooltip>
                ))}
              {getPosition(score.positionId) && <InfoButton {...props} />}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

const RankTableScore = (props: RankTableScoreProps) => {
  const { score, phase, squad } = props;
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
    <span className="ms-auto flex">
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
    return <CompactScore {...props} badges={badges} />;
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
