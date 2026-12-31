import { Button } from "@heroui/react";
import dayjs from "dayjs";
import { useState } from "react";
import { Megaphone } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import CJoliCard from "../../components/CJoliCard";
import CJoliModal from "../../components/CJoliModal";
import CJoliSection from "../../components/CJoliSection";
import { useCJoli } from "../../hooks/useCJoli";
import { useModal } from "../../hooks/useModal";
import { useToast } from "../../hooks/useToast";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import ConfirmationModal from "../../modals/ConfirmationModal";
import { saveAnnouncement } from "../../services/settingService";

interface Draft {
  text: string;
}

// the message of the organizer to everybody
const Announcement = ({ onSaved }: { onSaved: () => Promise<unknown> }) => {
  const { tourney } = useCJoli();
  const { isAdmin } = useUser();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const uid = useUid();
  const { setShow } = useModal("announcement");
  const { setShowWithData: confirm } = useModal<Draft>("confirmAnnouncement");
  // kept when the confirmation is refused
  const [draft, setDraft] = useState<string>();
  const text = tourney?.announcement;
  const isOver = dayjs(tourney?.endTime).isBefore(dayjs(), "day");
  if (!tourney || isOver || (!text && !isAdmin)) {
    return null;
  }

  const save = async (value: Draft) => {
    try {
      await saveAnnouncement(uid, value.text);
      setDraft(undefined);
      await onSaved();
      return true;
    } catch {
      showToast(
        "danger",
        t("matchSheet.error", "Not saved, check the connection and try again"),
      );
      return false;
    }
  };
  const title = t("home.announcement", "Announcement of the organizer");

  return (
    <CJoliSection data-testid="announcement">
      <CJoliCard className="flex flex-wrap items-center gap-3 p-3 md:p-4">
        <Megaphone aria-hidden size={24} className="shrink-0" />
        {text && (
          <div className="min-w-0 flex-[1_1_14rem]">
            <p className="break-words text-lg font-semibold whitespace-pre-line">
              {text}
            </p>
            <p className="text-sm text-gray-600">
              {title} · {dayjs(tourney.announcementTime).format("dddd LT")}
            </p>
          </div>
        )}
        {isAdmin && (
          <Button variant="outline" onPress={() => setShow(true)}>
            {text
              ? t("button.edit", "Edit")
              : t("home.writeAnnouncement", "Write an announcement")}
          </Button>
        )}
        {isAdmin && text && (
          <Button variant="outline" onPress={() => confirm(true, { text: "" })}>
            {t("button.delete", "Delete")}
          </Button>
        )}
      </CJoliCard>
      <CJoliModal<Draft>
        id="announcement"
        title={title}
        fields={[
          {
            id: "text",
            label: t("home.announcementText", "Text (200 characters maximum)"),
            type: "textarea",
            // same limit on the server
            max: 200,
            required: true,
            autoFocus: true,
          },
        ]}
        values={{ text: draft ?? text ?? "" }}
        onSubmit={async (data) => {
          setDraft(data.text);
          confirm(true, { text: data.text.trim() });
          return true;
        }}
      >
        <p className="text-sm text-gray-600">
          {t(
            "home.announcementHelp",
            "Shown on the tourney, and sent to the phones which follow one of its teams.",
          )}
        </p>
      </CJoliModal>
      <ConfirmationModal<Draft>
        id="confirmAnnouncement"
        title={title}
        message={(data) => (
          <>
            <p>
              {data.text
                ? t("home.sendAnnouncement", "Send this announcement?")
                : t("home.removeAnnouncement", "Delete this announcement?")}
            </p>
            <p className="font-semibold">{data.text || text}</p>
          </>
        )}
        onConfirm={save}
      />
    </CJoliSection>
  );
};

export default Announcement;
