import { Chip } from "@heroui/react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useCJoli } from "../../hooks/useCJoli";
import { Tourney } from "../../models";
import { formatDates, getShortName, isHidden } from "./tourneys";

// a tourney which is live or to come
export const TourneyCard = ({
  tourney,
  isLive,
}: {
  tourney: Tourney;
  isLive?: boolean;
}) => {
  const { selectTourney } = useCJoli();
  const { t, i18n } = useTranslation();
  return (
    <Link
      to={`/${tourney.uid}`}
      onClick={() => selectTourney(tourney)}
      className="flex flex-col gap-1 rounded-xl bg-team-secondary p-4 text-team-secondary-foreground shadow-sm transition-transform hover:scale-[1.02]"
    >
      <span className="flex items-center gap-2 font-semibold">
        {isLive && (
          <span className="size-3 animate-pulse rounded-full bg-current" />
        )}
        <span className="inline-block first-letter:uppercase">
          {isLive
            ? t("select.live", "Live")
            : dayjs(tourney.startTime).fromNow()}
        </span>
        {/* only an administrator gets it */}
        {isHidden(tourney) && (
          <Chip size="sm">{t("select.hidden", "Hidden")}</Chip>
        )}
      </span>
      <span className="text-2xl font-bold">{getShortName(tourney)}</span>
      <span>
        {[tourney.category, formatDates(tourney, i18n.resolvedLanguage)]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </Link>
  );
};

// a past tourney, on one line
export const TourneyLine = ({ tourney }: { tourney: Tourney }) => {
  const { selectTourney } = useCJoli();
  const { i18n } = useTranslation();
  return (
    <Link
      to={`/${tourney.uid}`}
      onClick={() => selectTourney(tourney)}
      className="flex min-h-12 items-center gap-2 py-2 hover:bg-black/5"
    >
      <span className="min-w-0 font-semibold">{getShortName(tourney)}</span>
      {tourney.category && <Chip size="sm">{tourney.category}</Chip>}
      <span className="ml-auto shrink-0 text-sm text-gray-600">
        {formatDates(tourney, i18n.resolvedLanguage, true)}
      </span>
    </Link>
  );
};
