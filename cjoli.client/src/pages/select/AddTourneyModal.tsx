import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import CJoliModal, { Field } from "../../components/CJoliModal";
import { useToast } from "../../hooks/useToast";
import { Tourney } from "../../models";
import * as settingService from "../../services/settingService";
import { createUid, getTournifyLink, HIDDEN_TIME } from "./tourneys";

interface NewTourney {
  name: string;
  startDate?: string;
  endDate?: string;
  category?: string;
  tournify?: string;
}

// hidden until an administrator shows it in the settings
const AddTourneyModal = ({ categories }: { categories: string[] }) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const client = useQueryClient();

  const fields: Field<NewTourney>[] = [
    {
      id: "name",
      label: t("setting.name", "Name"),
      type: "text",
      required: true,
      autoFocus: true,
    },
    {
      id: "category",
      label: t("setting.category", "Category"),
      type: "select",
      creatable: true,
      options: categories.map((c) => ({ label: c, value: c })),
    },
    {
      id: "startDate",
      label: t("setting.firstDay", "First day"),
      type: "date",
    },
    { id: "endDate", label: t("setting.lastDay", "Last day"), type: "date" },
    {
      id: "tournify",
      label: t(
        "setting.fromTournify",
        "Or its Tournify link, which gives the dates, the teams and the matches",
      ),
      type: "text",
    },
  ];

  const showError = (text: string) => {
    showToast("danger", text);
    return false;
  };

  const onSubmit = async (data: NewTourney) => {
    const uid = createUid(data.name);
    const tournify = getTournifyLink(data.tournify);
    if (!uid) {
      return showError(t("setting.badName", "Use letters or numbers"));
    }
    if (!tournify && !data.startDate) {
      return showError(
        t("setting.noDate", "Fill in the first day, or the Tournify link"),
      );
    }
    const today = dayjs().format("YYYY-MM-DD");
    const start = data.startDate ?? today;
    const end = data.endDate ?? start;
    if (end < start) {
      return showError(
        t("setting.badDates", "The last day is before the first one"),
      );
    }
    try {
      await settingService.importTourney({
        uid,
        name: data.name.trim(),
        category: data.category,
        startTime: `${start}T00:00:00`,
        endTime: `${end}T23:59:00`,
        displayTime: HIDDEN_TIME,
        rule: "simple",
        tournify,
      } as unknown as Tourney);
    } catch (error) {
      return showError(
        axios.isAxiosError(error) && error.response?.status == 409
          ? t("setting.alreadyExists", "A tourney already has this name")
          : t(
              "matchSheet.error",
              "Not saved, check the connection and try again",
            ),
      );
    }
    if (tournify) {
      // the tourney exists: its settings give a second try
      const synchro = await settingService
        .synchroTourney(uid)
        .catch(() => undefined);
      synchro || showError(t("setting.synchroError", "Synchronization failed"));
    }
    await client.invalidateQueries({ queryKey: ["getTourneys"] });
    navigate(`/${uid}/setting`);
    return true;
  };

  return (
    <CJoliModal
      id="addTourney"
      title={t("select.addTourney", "Add Tourney")}
      fields={fields}
      onSubmit={onSubmit}
    >
      <p className="text-sm text-gray-600">
        {t(
          "setting.newHidden",
          "The tourney stays hidden until you show it in its settings.",
        )}
      </p>
    </CJoliModal>
  );
};

export default AddTourneyModal;
