import { Button } from "@heroui/react";
import { ChatLeftDots } from "react-bootstrap-icons";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { usePath } from "../../../hooks/useUid";

const ChatButton = () => {
  const navigate = useNavigate();
  const path = usePath();
  const { t } = useTranslation();

  return (
    <Button
      onPress={() => navigate(`${path}chat`)}
      variant="secondary"
      className="shadow-lg"
    >
      {t("button.botAI", "Chat with BotAI")}
      <ChatLeftDots />
    </Button>
  );
};

export default ChatButton;
