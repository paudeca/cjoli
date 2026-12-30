import { Alert, Button } from "@heroui/react";
import { useEffect, useState } from "react";
import ContentModal from "./ContentModal";
import UploadImageInput from "../components/UploadImageInput";
import { QrCode, Whatsapp } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import QrCodeImage from "../components/QrCode";
import { useModal } from "../hooks/useModal";
import { useShareUrls } from "../hooks/useShareUrls";

const UploadImageModal = () => {
  const { t } = useTranslation();
  const { whatsapp, photos } = useShareUrls();
  const { show } = useModal("uploadImage");
  const [isSent, setIsSent] = useState(false);
  const [showCode, setShowCode] = useState(false);
  useEffect(() => {
    if (show) {
      setIsSent(false);
      setShowCode(false);
    }
  }, [show]);

  return (
    <ContentModal
      id="uploadImage"
      title={t("gallery.sendPhoto", "Send your photos")}
    >
      {isSent ? (
        <Alert status="success" className="mb-3">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {t("gallery.sent", "Thank you! Waiting for validation")}
            </Alert.Title>
          </Alert.Content>
        </Alert>
      ) : (
        <p className="mb-3">
          {t(
            "gallery.beforeSend",
            "Your photos will be visible once an administrator has validated them.",
          )}
        </p>
      )}
      <UploadImageInput onSent={() => setIsSent(true)} />
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 border-t border-separator pt-4">
        {whatsapp && (
          <>
            <Button onPress={() => window.open(whatsapp)}>
              <Whatsapp />
              <Trans i18nKey="gallery.whatsapp">WhatsApp</Trans>
            </Button>
            <span>{t("gallery.or", "or")}</span>
          </>
        )}
        <Button aria-expanded={showCode} onPress={() => setShowCode(!showCode)}>
          <QrCode />
          <Trans i18nKey="gallery.qrCode">QRCode</Trans>
        </Button>
        {showCode && (
          <QrCodeImage
            value={photos}
            label={t("gallery.qrCode", "QRCode")}
            className="size-56"
          />
        )}
      </div>
    </ContentModal>
  );
};

export default UploadImageModal;
