import useUid from "../hooks/useUid";
import { FilePond, registerPlugin } from "react-filepond";
import FilePondPluginImagePreview from "filepond-plugin-image-preview";
import FilePondPluginFileValidateType from "filepond-plugin-file-validate-type";
import FilePondPluginFileValidateSize from "filepond-plugin-file-validate-size";
import FilePondPluginImageExifOrientation from "filepond-plugin-image-exif-orientation";

import "filepond/dist/filepond.min.css";
import "filepond-plugin-image-preview/dist/filepond-plugin-image-preview.css";
import { useTranslation } from "react-i18next";

registerPlugin(
  FilePondPluginImagePreview,
  FilePondPluginFileValidateType,
  FilePondPluginFileValidateSize,
  FilePondPluginImageExifOrientation,
);

const url = import.meta.env.VITE_API_URL;

const UploadImageInput = ({ onSent }: { onSent: () => void }) => {
  const uid = useUid();
  const { t } = useTranslation();

  return (
    <FilePond
      allowMultiple
      maxFiles={10}
      imagePreviewHeight={100}
      // the server keeps what it received
      allowRevert={false}
      onprocessfile={(error) => !error && onSent()}
      server={`${url}/cjoli/${uid}/upload`}
      name="files"
      labelIdle={t("gallery.selectImage", "Click to choose your photos")}
      labelFileProcessing={t("gallery.sending", "Sending…")}
      labelFileProcessingComplete={t("gallery.photoSent", "Sent")}
      labelFileProcessingError={t("gallery.sendError", "Not sent")}
      labelFileTypeNotAllowed={t("gallery.wrongType", "JPEG or PNG only")}
      fileValidateTypeLabelExpectedTypes=""
      labelMaxFileSizeExceeded={t("gallery.tooLarge", "Photo too large")}
      labelMaxFileSize="10 MB max"
      labelTapToCancel=""
      labelTapToRetry=""
      credits={false}
      acceptedFileTypes={["image/png", "image/jpeg"]}
      maxFileSize="10MB"
      instantUpload={true}
    />
  );
};

export default UploadImageInput;
