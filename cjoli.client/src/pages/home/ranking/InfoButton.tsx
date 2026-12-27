import {
  CaretDownFill,
  CaretUpFill,
  InfoCircle,
  ViewStacked,
} from "react-bootstrap-icons";
import { Fragment, ReactNode } from "react";
import { Phase, Score, ScoreSource, Squad } from "../../../models";
import { Trans, useTranslation } from "react-i18next";
import CJoliPopover from "../../../components/CJoliPopover";
import { useCJoli } from "../../../hooks/useCJoli";

const Line = ({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) => (
  <div className="border-b border-separator py-2">
    <div className="font-bold">{label}</div>
    {children}
  </div>
);

interface InfoButtonProps {
  score: Score;
  phase: Phase;
  squad?: Squad;
}

const InfoButton = ({ score, phase, squad }: InfoButtonProps) => {
  const { getTeamInfo, tourney, getScoreFromPosition, findTeam, getTeamLogo } =
    useCJoli();

  const { t } = useTranslation();
  const { name } = getTeamInfo(score.positionId);
  const team = findTeam(score);
  if (!tourney) {
    return <></>;
  }
  const {
    config: { win, neutral, loss, goalFor },
  } = tourney;

  const details = [
    { label: "V", value: score.win, pts: win },
    { label: "N", value: score.neutral, pts: neutral },
    { label: "D", value: score.loss, pts: loss },
    { label: "G", value: score.goalFor, pts: goalFor },
  ];
  let i = 0;
  const result = details.reduce((acc, d) => {
    if (d.value != 0 && d.pts != 0) {
      return [
        ...acc,
        <Fragment key={i++}>
          {acc.length > 0 && <> + </>}
          <b>{d.value}</b>
          {d.label} x <b>{d.pts}</b>
        </Fragment>,
      ];
    }
    return acc;
  }, [] as ReactNode[]);

  const sources = Object.keys(score.sources)
    .map((k) => ({ ...score.sources[parseInt(k)], positionId: parseInt(k) }))
    .filter((s) => s.type != "total");

  const getSourceValue = (source: ScoreSource) => {
    switch (source.type) {
      case "direct":
        return source.winner ? (
          <div className="font-bold">
            <Trans i18nKey="ranking.victory-direct">Direct victory</Trans>
          </div>
        ) : (
          <div className="font-bold">
            <Trans i18nKey="ranking.defeat-direct">Direct defeat</Trans>
          </div>
        );
    }
    return (
      <div>
        <Trans
          i18nKey={`ranking.source.${source.type}${
            source.winner ? "" : "-min"
          }`}
        >
          {source.type}
        </Trans>{" "}
        : <span className="font-bold">{source.value}</span>
      </div>
    );
  };

  return (
    <CJoliPopover
      label={`${t("ranking.calculation", "Calculation")} - ${name}`}
      trigger={<InfoCircle size={18} />}
      className="size-10 rounded-full text-gray-500 hover:text-black md:size-8"
      title={
        <span className="flex items-center gap-2">
          <img src={getTeamLogo(team)} alt="" className="size-5" />
          {name}
        </span>
      }
    >
      <Line label={<Trans i18nKey="ranking.rank">Rank</Trans>}>
        {score.rank}
      </Line>
      <Line label="PTS">{score.total}</Line>
      {score.total != 0 && (
        <Line label={<Trans i18nKey="ranking.calculation">Calculation</Trans>}>
          {result} = {score.total}
        </Line>
      )}
      {sources.map((s) => {
        const positionB = s.positionId;
        const teamB = findTeam({ positionId: positionB });
        const scoreB = getScoreFromPosition(positionB, phase, squad);

        return (
          <Line
            key={positionB}
            label={
              <span className="flex items-center gap-1">
                <Trans i18nKey="ranking.equality">Equality</Trans>
                {scoreB && score.rank == scoreB.rank && <ViewStacked />}
                {scoreB && score.rank < scoreB.rank && (
                  <CaretUpFill color="rgb(25, 135, 84)" />
                )}
                {scoreB && score.rank > scoreB.rank && (
                  <CaretDownFill color="rgb(220, 53, 69)" />
                )}
              </span>
            }
          >
            <span className="flex items-center gap-2">
              <img src={getTeamLogo(teamB)} alt="" className="size-5" />
              {getTeamInfo(positionB).name}
            </span>
            {getSourceValue(score.sources[positionB])}
          </Line>
        );
      })}
    </CJoliPopover>
  );
};

export default InfoButton;
