import { Button, Chip } from "@heroui/react";
import { useTranslation } from "react-i18next";
import { Message } from "../../models";

interface PhotoActionsProps {
  photo: Message;
  // none for a photo of the gallery
  publishLabel?: string;
  isSelected: boolean;
  onSelect: () => void;
  onPublish: () => void;
  onHide: () => void;
  onDelete: () => void;
}

// what an admin can do with a photo
const PhotoActions = ({
  photo,
  publishLabel,
  isSelected,
  onSelect,
  onPublish,
  onHide,
  onDelete,
}: PhotoActionsProps) => {
  const { t } = useTranslation();
  if (!publishLabel) {
    return (
      <Button size="sm" variant="danger-soft" className="mt-1" onPress={onHide}>
        {t("gallery.hide", "Remove")}
      </Button>
    );
  }
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2">
      <input
        type="checkbox"
        aria-label={t("gallery.select", "Select the photo")}
        className="size-8 accent-accent"
        checked={isSelected}
        onChange={onSelect}
      />
      {photo.isReported && (
        <Chip color="danger">{t("gallery.isReported", "Reported")}</Chip>
      )}
      <Button size="sm" onPress={onPublish}>
        {publishLabel}
      </Button>
      <Button size="sm" variant="danger" onPress={onDelete}>
        {t("button.delete", "Delete")}
      </Button>
    </div>
  );
};

export default PhotoActions;
