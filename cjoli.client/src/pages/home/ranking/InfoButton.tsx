import { InfoCircle } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import CJoliPopover from "../../../components/CJoliPopover";
import { useCJoli } from "../../../hooks/useCJoli";
import { getChances, getPointRows, ScoreTable } from "./points";
import ScorePlan from "./ScorePlan";

const Line = ({ label, value }: { label: string; value: string | number }) => (
  <div className="flex justify-between gap-3 py-1">
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

const Points = (props: ScoreTable) => {
  const { t } = useTranslation();
  const { results, removed, other } = getPointRows(props);
  const getLabel = ({ key, count }: (typeof results)[number]) =>
    ({
      win: t("team.win", { count }),
      neutral: t("team.draw", { count }),
      loss: t("team.loss", { count }),
      forfeit: `${t("match.forfeit", "Forfeit")} : ${count}`,
      goalFor: `${t("rank.goalFor", "Goals for")} : ${count}`,
    })[key];
  return (
    <>
      {results.map((row) => (
        <Line
          key={row.key}
          label={`${getLabel(row)} × ${row.points}`}
          value={row.value}
        />
      ))}
      {!!removed && (
        <Line
          label={t("ranking.removedPoints", "Points removed")}
          value={-removed}
        />
      )}
      {!!other && (
        <Line label={t("ranking.otherPoints", "Other points")} value={other} />
      )}
      <div className="font-bold">
        <Line
          label={t("rank.total", "Points")}
          value={props.scores[props.index].total}
        />
      </div>
    </>
  );
};

const Chances = (props: ScoreTable) => {
  const { t } = useTranslation();
  const { getTeamInfo } = useCJoli();
  const chances = getChances(props);
  if (!chances) return null;
  const { remaining, max, gaps } = chances;
  return (
    <>
      <div className="mt-2 border-t border-separator pt-2">
        <Line
          label={t("ranking.remainingMatches", "Matches left")}
          value={remaining}
        />
        {max !== undefined && (
          <Line
            label={t("ranking.maxPoints", "Most points possible")}
            value={max}
          />
        )}
        {gaps.map(({ positionId, points }) => {
          const team = getTeamInfo(positionId).name;
          return (
            <Line
              key={positionId}
              label={
                props.index == 0
                  ? t("ranking.leadOver", { team })
                  : t("ranking.gapTo", { team })
              }
              value={points || t("ranking.samePoints", "Level")}
            />
          );
        })}
      </div>
      <ScorePlan {...props} />
    </>
  );
};

// how a team got its points, and what it can still get
const InfoButton = (props: ScoreTable) => {
  const { getTeamInfo, findTeam, getTeamLogo } = useCJoli();
  const { t } = useTranslation();
  const score = props.scores[props.index];
  const { name } = getTeamInfo(score.positionId);

  return (
    <CJoliPopover
      label={`${t("ranking.pointsDetails", "Points in detail")} - ${name}`}
      trigger={<InfoCircle size={18} />}
      className="size-10 rounded-full text-gray-500 hover:text-black md:size-8"
      title={
        <span className="flex items-center gap-2">
          <img src={getTeamLogo(findTeam(score))} alt="" className="size-5" />
          {name}
        </span>
      }
    >
      <div className="w-72 max-w-full text-sm">
        <Points {...props} />
        <Chances {...props} />
      </div>
    </CJoliPopover>
  );
};

export default InfoButton;
