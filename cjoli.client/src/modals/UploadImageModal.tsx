import { Alert, Button } from "@heroui/react";
import { useEffect, useState } from "react";
import ContentModal from "./ContentModal";
import UploadImageInput from "../components/UploadImageInput";
import { QrCode, Whatsapp } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { useCJoli } from "../hooks/useCJoli";
import { useModal } from "../hooks/useModal";

const UploadImageModal = () => {
  const { tourney } = useCJoli();
  const { t } = useTranslation();
  const whatsapp = tourney?.whatsappNumber?.replace("+", "");
  const { show } = useModal("uploadImage");
  const [isSent, setIsSent] = useState(false);
  useEffect(() => {
    if (show) setIsSent(false);
  }, [show]);
  const { setShowWithData: showImage } = useModal<string>("image");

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
      {whatsapp && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 border-t border-separator pt-4">
          <Button onPress={() => window.open(`https://wa.me/${whatsapp}`)}>
            <Whatsapp />
            <Trans i18nKey="gallery.whatsapp">WhatsApp</Trans>
          </Button>
          <span>{t("gallery.or", "or")}</span>
          <Button onPress={() => showImage(true, `/qrcodes/${whatsapp}.png`)}>
            <QrCode />
            <Trans i18nKey="gallery.qrCode">QRCode</Trans>
          </Button>
        </div>
      )}
    </ContentModal>
  );
};

export default UploadImageModal;
