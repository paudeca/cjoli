import { useState } from "react";
import { Spinner } from "@heroui/react";
import { CheckCircle, XCircle } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import IconButton from "../../../components/IconButton";

interface ScoreButtonProps {
  id: string;
  action: "remove" | "save";
  onClick: () => Promise<void>;
}

const ScoreButton = ({ id, action, onClick }: ScoreButtonProps) => {
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const isSave = action == "save";
  const handleClick = async () => {
    setLoading(true);
    await onClick();
    setLoading(false);
  };
  return (
    <IconButton
      label={isSave ? t("button.save", "Save") : t("button.delete", "Delete")}
      onClick={handleClick}
      disabled={loading}
      data-testid={id}
      className={isSave ? "text-green-700" : "text-red-600"}
    >
      {loading ? (
        <Spinner size="sm" color={isSave ? "success" : "danger"} />
      ) : isSave ? (
        <CheckCircle size={28} />
      ) : (
        <XCircle size={28} />
      )}
    </IconButton>
  );
};

export default ScoreButton;
