import { ChevronRight, JournalText } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { isLiveMatch } from "../../match/matchSheet";
import { useMatchRow, useOpenSheet } from "./useMatchRow";

// isLink: inside a match which opens its sheet, only for the keyboard and the eyes
const MatchSheetButton = ({ isLink }: { isLink?: boolean }) => {
  const { match, modeCast } = useMatchRow();
  const open = useOpenSheet();
  const { t } = useTranslation();
  if (modeCast || match.isEvent) {
    return null;
  }
  const label = t("matchSheet.title", "Match sheet");
  if (isLink) {
    return (
      <button
        type="button"
        aria-label={label}
        data-testid={`sheet-m${match.id}`}
        className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-500 focus-visible:outline-2 focus-visible:outline-focus"
      >
        <ChevronRight size={14} aria-hidden />
      </button>
    );
  }
  const isStarted = match.done || isLiveMatch(match);
  // native button like IconButton: there is one by match
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-testid={`sheet-m${match.id}`}
      className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-sm font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:h-8 ${isStarted ? "bg-accent text-accent-foreground" : "bg-gray-200 text-gray-700"}`}
      onClick={open}
    >
      <JournalText size={16} aria-hidden />
      <Trans i18nKey="matchSheet.button">Sheet</Trans>
    </button>
  );
};

export default MatchSheetButton;
