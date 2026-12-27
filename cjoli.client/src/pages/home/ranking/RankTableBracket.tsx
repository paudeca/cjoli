import { IMatch, Match, MatchType, Phase, Squad } from "../../../models";
import TeamName from "../../../components/TeamName";
import ScoreBadge from "../../../components/ScoreBadge";
import { useCJoli } from "../../../hooks/useCJoli";
import { useUser } from "../../../hooks/useUser";
import { CJoliTitle } from "../../../components/CJoliCard";

type Bracket = Partial<Record<MatchType, Match[]>>;

const MatchBracket = ({ match }: { match: Match }) => {
  const { isXl } = useCJoli();
  const { isAdmin, userConfig } = useUser();
  const hasUserMatch =
    match.userMatch && (!isAdmin || userConfig.useCustomEstimate);
  const imatch: IMatch =
    !match.done && match.userMatch && hasUserMatch
      ? { ...match.userMatch, done: true }
      : match;
  const teams = [
    { mode: "A", positionId: match.positionIdA },
    { mode: "B", positionId: match.positionIdB },
  ] as const;

  return (
    <div
      className={`w-full rounded-xl border border-border bg-white p-2 shadow-sm ${isXl ? "text-4xl" : ""}`}
    >
      {match.name && (
        <CJoliTitle className="text-sm">
          <span className={isXl ? "text-3xl" : ""}>{match.name}</span>
        </CJoliTitle>
      )}
      {teams.map(({ mode, positionId }) => (
        <div
          key={mode}
          className="flex min-h-10 items-center justify-between gap-2"
        >
          <TeamName positionId={positionId} hideFavorite />
          {imatch.done && <ScoreBadge match={imatch} mode={mode} />}
        </div>
      ))}
    </div>
  );
};

const Round = ({
  matches = [],
  className = "",
}: {
  matches?: (Match | undefined)[];
  className?: string;
}) => (
  <div
    className={`flex min-w-0 flex-1 flex-col justify-around gap-3 ${className}`}
  >
    {matches.map((m) => m && <MatchBracket key={m.id} match={m} />)}
  </div>
);

// The next round is reached with a horizontal swipe
const SwipeBracket = ({ bracket }: { bracket: Bracket }) => (
  <div className="flex lg:hidden snap-x snap-mandatory gap-3 overflow-x-auto p-3">
    {[bracket.Quarter, bracket.Semi, bracket.Final].map(
      (matches, i) =>
        !!matches?.length && (
          <Round
            key={i}
            matches={matches}
            className="flex-[0_0_88%] md:flex-[0_0_45%] snap-center"
          />
        ),
    )}
  </div>
);

const DesktopBracket = ({ bracket }: { bracket: Bracket }) => {
  const { isXl } = useCJoli();
  const { Quarter = [], Semi = [], Final = [] } = bracket;
  const hasQuarter = Quarter.length > 0 && !isXl;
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
      <SwipeBracket bracket={bracket} />
      <DesktopBracket bracket={bracket} />
    </>
  );
};

export default RankTableBracket;
