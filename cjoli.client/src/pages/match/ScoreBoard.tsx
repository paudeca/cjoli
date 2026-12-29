import dayjs from "dayjs";
import { ReactNode } from "react";
import { Trans } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useCJoli } from "../../hooks/useCJoli";
import useUid, { usePath } from "../../hooks/useUid";
import { Match } from "../../models";
import LiveChip from "../home/match/LiveChip";
import { getSheetScore, getWinner, isLiveMatch } from "./matchSheet";

const BoardTeam = ({ positionId }: { positionId: number }) => {
  const { findTeam, getTeamInfo, getTeamLogo } = useCJoli();
  const navigate = useNavigate();
  const path = usePath();
  const uid = useUid();
  const team = findTeam({ positionId });
  const logo = getTeamLogo(team);
  // color or flag of the team in this tourney
  const suffix = uid != "cholet2026" ? team?.datas?.logo : undefined;
  const content = (
    <>
      {logo && (
        <img src={logo} alt="" className="size-16 object-contain md:size-24" />
      )}
      <span className="w-full font-semibold break-words">
        {suffix && (
          <img
            src={suffix}
            alt=""
            className="mr-1 inline size-6 object-contain"
          />
        )}
        {getTeamInfo(positionId, undefined, false).name}
      </span>
    </>
  );
  const className = "flex w-full min-w-0 flex-col items-center gap-2 text-center";
  // a position without a known team has no page
  return team ? (
    <button
      type="button"
      className={`cursor-pointer rounded-xl p-1 hover:bg-black/5 ${className}`}
      onClick={() => navigate(`${path}team/${team.id}`)}
    >
      {content}
    </button>
  ) : (
    <div className={`p-1 ${className}`}>{content}</div>
  );
};

interface ScoreBoardProps {
  match: Match;
  // the person who fills in the sheet keeps the score before the match
  canEdit: boolean;
  // under each team
  children: (team: "A" | "B") => ReactNode;
}

const ScoreBoard = ({ match, canEdit, children }: ScoreBoardProps) => {
  const { getSquad } = useCJoli();
  const time = dayjs(match.time);
  const isLive = isLiveMatch(match);
  const { scoreA, scoreB } = match.done ? match : getSheetScore(match);
  const winner = match.done ? getWinner(match) : undefined;
  const color = (team: "A" | "B") => (winner == team ? "text-green-700" : "");

  return (
    <>
      <div className="flex flex-col items-center gap-1 text-center text-sm text-gray-600">
        {isLive && <LiveChip />}
        {match.done && (
          <b className="text-black">
            <Trans i18nKey="betScore.finalScore">Final score</Trans>
          </b>
        )}
        <span>
          {time.format("dddd LL LT")} · {getSquad(match.squadId)?.name}
          {match.location && ` · ${match.location}`}
        </span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
        <BoardTeam positionId={match.positionIdA} />
        {match.done || isLive || canEdit ? (
          <div className="pt-3 text-5xl font-bold whitespace-nowrap md:pt-7">
            <span className={color("A")} data-testid="sheet-scoreA">
              {scoreA}
            </span>
            <span className="px-2 text-3xl text-gray-500">–</span>
            <span className={color("B")} data-testid="sheet-scoreB">
              {scoreB}
            </span>
          </div>
        ) : (
          <div className="pt-2 text-center md:pt-6" data-testid="matchTime">
            <div className="text-4xl font-bold">{time.format("LT")}</div>
            <div className="text-sm text-gray-600">{time.fromNow()}</div>
          </div>
        )}
        <BoardTeam positionId={match.positionIdB} />
      </div>
      {canEdit && (
        <div className="grid grid-cols-2 gap-3">
          {(["A", "B"] as const).map((team) => (
            <div key={team} className="flex flex-col gap-2">
              {children(team)}
            </div>
          ))}
        </div>
      )}
    </>
  );
};

export default ScoreBoard;
