import { useState } from "react";
import { Spinner } from "@heroui/react";
import { CheckCircle, XCircle } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import ButtonLoading from "../../../components/ButtonLoading";
import CJoliPopover from "../../../components/CJoliPopover";
import IconButton from "../../../components/IconButton";
import { useToast } from "../../../hooks/useToast";

interface ScoreButtonProps {
  id: string;
  action: "remove" | "save";
  warning?: string;
  onClick: () => Promise<void>;
}

const ScoreButton = ({ id, action, warning, onClick }: ScoreButtonProps) => {
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const { showToast } = useToast();
  const handleClick = async () => {
    setLoading(true);
    try {
      await onClick();
    } catch {
      showToast(
        "danger",
        t("matchSheet.error", "Not saved, check the connection and try again"),
      );
    } finally {
      setLoading(false);
    }
  };
  if (action == "remove") {
    return (
      <CJoliPopover
        label={t("match.removeScore", "Delete this score?")}
        title={t("match.removeScore", "Delete this score?")}
        trigger={<XCircle size={28} />}
        className="size-11 text-red-600"
      >
        {warning && <p className="mb-3 max-w-64">{warning}</p>}
        <ButtonLoading variant="danger" onClick={handleClick}>
          {t("button.delete", "Delete")}
        </ButtonLoading>
      </CJoliPopover>
    );
  }
  return (
    <IconButton
      label={t("button.save", "Save")}
      onClick={handleClick}
      disabled={loading}
      data-testid={id}
      className="text-green-700"
    >
      {loading ? (
        <Spinner size="sm" color="success" />
      ) : (
        <CheckCircle size={28} />
      )}
    </IconButton>
  );
};

export default ScoreButton;
