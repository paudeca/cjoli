import { JournalText } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { usePath } from "../../../hooks/useUid";
import { isLiveMatch } from "../../match/matchSheet";
import { useMatchRow } from "./useMatchRow";

const MatchSheetButton = () => {
  const { match, modeCast } = useMatchRow();
  const path = usePath();
  const navigate = useNavigate();
  const { t } = useTranslation();
  if (modeCast || match.isEvent) {
    return null;
  }
  const isStarted = match.done || isLiveMatch(match);
  // native button like IconButton: there is one by match
  return (
    <button
      type="button"
      aria-label={t("matchSheet.title", "Match sheet")}
      title={t("matchSheet.title", "Match sheet")}
      data-testid={`sheet-m${match.id}`}
      className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-sm font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:h-8 ${isStarted ? "bg-accent text-accent-foreground" : "bg-gray-200 text-gray-700"}`}
      onClick={() => navigate(`${path}match/${match.id}`)}
    >
      <JournalText size={16} aria-hidden />
      <Trans i18nKey="matchSheet.button">Sheet</Trans>
    </button>
  );
};

export default MatchSheetButton;
