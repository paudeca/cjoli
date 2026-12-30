import BetScoreBadge from "../../components/BetScoreBadge";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import { formatRank, getPlayers } from "../rank/players";

const BetScoreTotal = () => {
  const { matches, ranking } = useCJoli();
  const { user } = useUser();
  const userMatches = matches.filter((m) => m.userMatch && m.done);
  if (userMatches.length == 0) {
    return null;
  }
  const score = userMatches.reduce((acc, m) => {
    return acc + (m.userMatch?.betScore || 0);
  }, 0);

  const rank = getPlayers(ranking).find((p) => p.userId == user?.id)?.rank;

  return (
    <span className="whitespace-nowrap">
      <BetScoreBadge score={score} />
      {rank && rank <= 3 && formatRank(rank)}
    </span>
  );
};

export default BetScoreTotal;
