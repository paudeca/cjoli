import { Button } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { useWatch } from "react-hook-form";
import { Trans, useTranslation } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import { useSetting } from "../../hooks/useSetting";
import { getTeams } from "../../services/cjoliService";
import { isHidden } from "../select/tourneys";
import { FieldGrid, SettingInput, SettingSelect } from "./SettingFields";
import { useOptions } from "./useOptions";

const HiddenNote = () => {
  const { tourney, setValue, save } = useSetting();
  if (!isHidden(tourney)) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-700 bg-amber-50 p-3">
      <span className="font-semibold">
        <Trans i18nKey="setting.hidden">
          This tourney is hidden: only its administrators see it.
        </Trans>
      </span>
      <Button
        onPress={async () => {
          setValue("displayTime", undefined, { shouldDirty: true });
          await save();
        }}
      >
        <Trans i18nKey="setting.show">Show it to everybody</Trans>
      </Button>
    </div>
  );
};

const TourneySetting = () => {
  const { tourney, control } = useSetting();
  const { t } = useTranslation();
  const { getRules } = useOptions();
  const { data: teams = [] } = useQuery({
    queryKey: ["getMainTeams"],
    queryFn: getTeams,
  });
  const rule = useWatch({ control, name: "rule" });
  return (
    <CJoliCard className="flex flex-col gap-3 p-3 md:p-4">
      <CJoliTitle>{t("menu.tourney", "Tourney")}</CJoliTitle>
      <HiddenNote />
      <FieldGrid>
        <SettingInput label={t("setting.name", "Name")} name="name" />
        <SettingInput
          label={t("setting.season", "Season")}
          name="season"
          help={t("setting.seasonHelp", "For example 2026/2027")}
        />
        <SettingInput
          label={t("setting.category", "Category")}
          name="category"
          help={t("setting.categoryHelp", "For example U11")}
        />
        <SettingSelect
          label={t("setting.hostTeam", "Host club")}
          name="hostTeamId"
          options={teams.map(({ id, name }) => ({ label: name, value: id }))}
          isClearable
          emptyValue={0}
          help={t(
            "setting.hostTeamHelp",
            "Gives its logo to the tourney. Empty: the club found in the name of the tourney",
          )}
        />
        <SettingSelect
          label={t("setting.ruleName", "Ranking rule")}
          name="rule"
          options={getRules(rule)}
          help={t("setting.ruleHelp", "Points for a win - a draw - a loss")}
        />
        <SettingInput
          label={t("setting.startTime", "Start")}
          name="startTime"
          type="datetime-local"
        />
        <SettingInput
          label={t("setting.endTime", "End")}
          name="endTime"
          type="datetime-local"
          help={t("setting.endTimeHelp", "The score links stop after this day")}
        />
        {!isHidden(tourney) && (
          <SettingInput
            label={t("setting.displayTime", "Visible from")}
            name="displayTime"
            type="datetime-local"
            help={t(
              "setting.displayTimeHelp",
              "Before this date, only the administrators see the matches. Empty: visible at once",
            )}
          />
        )}
        <SettingInput
          label={t("setting.matchDuration", "Duration of a match (minutes)")}
          name="matchDuration"
          type="number"
          help={t("setting.matchDurationHelp", "0 if it is not known")}
        />
        <SettingInput
          label={t("setting.tournify", "Tournify link")}
          name="tournify"
          help={t(
            "setting.tournifyHelp",
            "The end of the address of the tourney on Tournify. Empty: the scores are filled in here",
          )}
        />
        <SettingInput
          label={t("setting.whatsappNumber", "WhatsApp number")}
          name="whatsappNumber"
          help={t(
            "setting.whatsappNumberHelp",
            "The number which receives the photos of the visitors",
          )}
        />
        <SettingInput
          label={t("setting.whatsappNotif", "WhatsApp alerts")}
          name="whatsappNotif"
          help={t(
            "setting.whatsappNotifHelp",
            "Numbers alerted when a photo arrives, separated by ;",
          )}
        />
      </FieldGrid>
    </CJoliCard>
  );
};

export default TourneySetting;
