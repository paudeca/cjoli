import dayjs from "dayjs";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { IMatch, Match, MatchType, Phase, Squad } from "../../../models";
import TeamName from "../../../components/TeamName";
import ScoreBadge from "../../../components/ScoreBadge";
import SimulatedScore from "../../../components/SimulatedScore";
import { useSimulation } from "../../../hooks/useSimulation";
import { useUser } from "../../../hooks/useUser";
import { useCJoli } from "../../../hooks/useCJoli";
import { usePath } from "../../../hooks/useUid";
import { CJoliTitle } from "../../../components/CJoliCard";
import { getBlocks } from "./bracket";

type Bracket = Partial<Record<MatchType, Match[]>>;

interface MatchBracketProps {
  match: Match;
  isTitle?: boolean;
  isPath?: boolean;
  isCompact?: boolean;
}

const MatchBracket = ({
  match,
  isTitle,
  isPath,
  isCompact,
}: MatchBracketProps) => {
  const path = usePath();
  const { t } = useTranslation();
  const { canScore } = useUser();
  const { isOn } = useSimulation();
  const hasUserMatch = match.userMatch && !canScore;
  const imatch: IMatch =
    !match.done && match.userMatch && hasUserMatch
      ? { ...match.userMatch, done: true }
      : match;
  const teams = [
    { mode: "A", positionId: match.positionIdA },
    { mode: "B", positionId: match.positionIdB },
  ] as const;

  return (
    <Link
      to={`${path}match/${match.id}`}
      className={`block w-full rounded-xl border p-2 text-black shadow-sm hover:bg-gray-50 ${isTitle ? "bg-amber-50" : "bg-white"} ${isPath ? "border-team-title ring-1 ring-team-title" : "border-border"}`}
    >
      {isCompact ? (
        <div className="flex flex-wrap justify-between gap-x-2 text-xs text-gray-600">
          <span className={isTitle ? "font-bold text-black" : ""}>
            {isTitle ? `🏆 ${t("rank.final", "Final")}` : match.name}
          </span>
          {!imatch.done && dayjs(match.time).format("ddd LT")}
        </div>
      ) : (
        match.name && <CJoliTitle className="text-sm">{match.name}</CJoliTitle>
      )}
      {teams.map(({ mode, positionId }) => (
        <div
          key={mode}
          className={`flex min-h-10 items-center justify-between ${isCompact ? "gap-1" : "gap-2"}`}
        >
          <TeamName
            positionId={positionId}
            hideFavorite
            className={isCompact ? "text-[13px] leading-tight" : ""}
          />
          {imatch.done && (
            <ScoreBadge
              match={imatch}
              mode={mode}
              // room for the names, two by two on a phone
              className={isCompact ? "min-w-7!" : ""}
            />
          )}
          {!imatch.done && isOn && match.estimate && (
            <SimulatedScore
              score={
                mode == "A" ? match.estimate.scoreA : match.estimate.scoreB
              }
            />
          )}
        </div>
      ))}
    </Link>
  );
};

const Round = ({ matches }: { matches: (Match | undefined)[] }) => (
  <div className="flex min-w-0 flex-1 flex-col justify-around gap-3">
    {matches.map((m) => m && <MatchBracket key={m.id} match={m} />)}
  </div>
);

const Line = ({ className }: { className: string }) => (
  <span aria-hidden className={`absolute ${className}`} />
);

const getLine = (isPath: boolean) =>
  isPath ? "border-team-title" : "border-gray-400";

// From top to bottom, the whole bracket on a phone: the semis side by side, then
// the final. The path of my team stands out
const FunnelBracket = ({ squad }: { squad: Squad }) => {
  const { tourney, isTeamInMatch } = useCJoli();
  const { userConfig } = useUser();
  const { favoriteTeamId } = userConfig;
  const title = tourney?.ranks.find((rank) => rank.order == 1);
  const isPath = (match?: Match) =>
    !!match && !!favoriteTeamId && isTeamInMatch(favoriteTeamId, match);

  const renderMatch = (match: Match, isTitle = false) => (
    <MatchBracket
      key={match.id}
      match={match}
      isTitle={isTitle}
      isPath={isPath(match)}
      isCompact
    />
  );

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-8 p-2 pb-6 lg:hidden">
      {getBlocks(squad.matches).map(({ sides, finals: [final, other] }, i) => (
        <div key={i}>
          <div
            className={`grid gap-2 ${sides.length > 1 ? "grid-cols-2" : ""}`}
          >
            {sides.map(({ quarters, semi }, side) => (
              <div
                key={side}
                className="flex min-w-0 flex-col justify-end gap-2"
              >
                {quarters.map((match) => renderMatch(match))}
                {semi && quarters.length > 0 && (
                  <div className="relative -my-2 h-6">
                    <Line
                      className={`inset-y-0 left-1/2 border-l-2 ${getLine(isPath(semi))}`}
                    />
                  </div>
                )}
                {semi && renderMatch(semi)}
              </div>
            ))}
          </div>
          {final && sides.length == 2 && (
            <div className="relative h-6">
              {/* the path last, above the other line */}
              {[...sides.entries()]
                .map(([side, { semi }]) => ({
                  side,
                  isMine: isPath(semi) && isPath(final),
                }))
                .sort((a, b) => Number(a.isMine) - Number(b.isMine))
                .map(({ side, isMine }) => (
                  <Fragment key={side}>
                    <Line
                      className={`top-0 h-1/2 border-b-2 ${side ? "right-1/4 left-1/2 border-r-2" : "right-1/2 left-1/4 border-l-2"} ${getLine(isMine)}`}
                    />
                    <Line
                      className={`top-1/2 bottom-0 left-1/2 -ml-px border-l-2 ${getLine(isMine)}`}
                    />
                  </Fragment>
                ))}
            </div>
          )}
          {final &&
            renderMatch(
              final,
              i == 0 && title?.squadId == squad.id && title.value == 1,
            )}
          {other && <div className="mx-6 mt-4">{renderMatch(other)}</div>}
        </div>
      ))}
    </div>
  );
};

const DesktopBracket = ({ bracket }: { bracket: Bracket }) => {
  const { Quarter = [], Semi = [], Final = [] } = bracket;
  const hasQuarter = Quarter.length > 0;
  return (
    <div className="hidden flex-col gap-6 p-4 lg:flex">
      <div className="flex gap-3">
        {hasQuarter && <Round matches={Quarter.slice(0, 2)} />}
        {Semi[0] && <Round matches={[Semi[0]]} />}
        <Round matches={Final.slice(0, 2)} />
        {Semi[1] && <Round matches={[Semi[1]]} />}
        {hasQuarter && <Round matches={Quarter.slice(2, 4)} />}
      </div>
      {Final[2] && (
        <div className="flex gap-3">
          <Round matches={[Semi[2]]} />
          <Round matches={Final.slice(2, 4)} />
          <Round matches={[Semi[3]]} />
        </div>
      )}
    </div>
  );
};

interface RankTableBracketProps {
  phase: Phase;
  squad: Squad;
}

const RankTableBracket = ({ squad }: RankTableBracketProps) => {
  const bracket: Bracket = {};
  [...squad.matches]
    .filter((m) => m.matchType)
    .sort((a, b) => a.matchOrder - b.matchOrder)
    .forEach((m) => (bracket[m.matchType!] ??= []).push(m));

  return (
    <>
      <FunnelBracket squad={squad} />
      <DesktopBracket bracket={bracket} />
    </>
  );
};

export default RankTableBracket;
