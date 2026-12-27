import { JournalText } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import IconButton from "../../../components/IconButton";
import { usePath } from "../../../hooks/useUid";
import { useMatchRights, useMatchRow } from "./useMatchRow";

const MatchSheetButton = () => {
  const { match, modeCast } = useMatchRow();
  const { canScore } = useMatchRights();
  const path = usePath();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const hasSheet = canScore || !!match.matchEvents?.length;
  if (modeCast || match.isEvent || !hasSheet) {
    return null;
  }
  return (
    <IconButton
      label={t("matchSheet.title", "Match sheet")}
      data-testid={`sheet-m${match.id}`}
      className="text-gray-500 hover:text-black"
      onClick={() => navigate(`${path}match/${match.id}`)}
    >
      <JournalText size={20} />
    </IconButton>
  );
};

export default MatchSheetButton;
