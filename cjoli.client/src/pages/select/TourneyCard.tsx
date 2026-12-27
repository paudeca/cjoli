import { Tourney } from "../../models";
import { useCJoli } from "../../hooks/useCJoli";
import { useNavigate } from "react-router-dom";
import { useTools } from "../../hooks/useTools";
import dayjs from "dayjs";
import { memo } from "react";

interface TourneyCardProps {
  tourney: Tourney;
  isLive: boolean;
}
const TourneyCard = ({ tourney, isLive }: TourneyCardProps) => {
  const { selectTourney } = useCJoli();
  const navigate = useNavigate();
  const { formatDate } = useTools();
  return (
    <button
      type="button"
      className="flex cursor-pointer flex-col gap-1 rounded-xl border border-border bg-white p-3 text-left shadow-sm transition-transform hover:scale-[1.02]"
      onClick={() => {
        selectTourney(tourney);
        navigate(tourney.uid);
      }}
    >
      <span className="text-lg font-semibold">{tourney.name}</span>
      <span className="text-sm text-gray-600">
        {[tourney.category, tourney.season].filter(Boolean).join(" · ")}
      </span>
      <span className="mt-auto font-medium">
        {formatDate(tourney.startTime)} -{" "}
        {formatDate(tourney.endTime, { upper: false })}
      </span>
      {isLive && (
        <span className="self-end text-sm text-gray-600">
          {dayjs(tourney.startTime).fromNow()}
        </span>
      )}
    </button>
  );
};

export const TourneyCardMemo = memo(TourneyCard);
export default TourneyCardMemo;
