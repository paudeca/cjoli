import { Button } from "@heroui/react";
import { Trash } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import { useMatch } from "../../hooks/useMatch";
import { useModal } from "../../hooks/useModal";
import useUid from "../../hooks/useUid";
import ConfirmationModal from "../../modals/ConfirmationModal";
import { Match } from "../../models";
import { useSheetLoss } from "./useSheetLoss";

interface ClearMatchButtonProps {
  match: Match;
  onError: () => void;
}

// the match starts again from zero: its score and its sheet
const ClearMatchButton = ({ match, onError }: ClearMatchButtonProps) => {
  const { t } = useTranslation();
  const { clearMatch } = useMatch(useUid());
  const { setShowWithData } = useModal<Match>("clearMatch");
  const loss = useSheetLoss(match);
  const label = match.done
    ? t("match.clearAll", "Clear the score and the sheet")
    : t("match.clearSheet", "Empty the match sheet");

  const clear = async () => {
    try {
      await clearMatch(match, true);
      return true;
    } catch {
      onError();
      return false;
    }
  };

  return (
    <>
      {!!match.matchEvents?.length && (
        <Button
          variant="outline"
          className="text-red-600"
          onPress={() => setShowWithData(true, match)}
        >
          <Trash aria-hidden /> {label}
        </Button>
      )}
      <ConfirmationModal<Match>
        id="clearMatch"
        title={label}
        message={() => loss}
        onConfirm={clear}
      />
    </>
  );
};

export default ClearMatchButton;
