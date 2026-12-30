import dayjs from "dayjs";
import TeamName from "../../components/TeamName";
import { Match } from "../../models";
import ScoreProposal from "../match/ScoreProposal";

// the matches with their buttons to give a score
const ScoreCards = ({
  title,
  matches,
}: {
  title: string;
  matches: Match[];
}) => {
  if (matches.length == 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">
        {title} ({matches.length})
      </h3>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {matches.map((match) => (
          <div key={match.id} className="flex flex-col gap-1">
            <span className="text-sm text-gray-600">
              {dayjs(match.time).format("dddd LT")}
              {match.location && ` · ${match.location}`}
            </span>
            <TeamName positionId={match.positionIdA} hideFavorite />
            <TeamName positionId={match.positionIdB} hideFavorite />
            <ScoreProposal match={match} isAlwaysShown />
          </div>
        ))}
      </div>
    </div>
  );
};

export default ScoreCards;
