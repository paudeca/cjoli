import ScoreBadge from "../../../components/ScoreBadge";
import { IMatch } from "../../../models";

const ScoreMatchView = ({ match }: { match: IMatch }) => (
  <span className="inline-flex items-center gap-2 font-bold">
    <ScoreBadge match={match} mode="A" />-
    <ScoreBadge match={match} mode="B" />
  </span>
);

export default ScoreMatchView;
