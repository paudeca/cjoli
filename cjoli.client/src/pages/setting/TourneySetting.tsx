import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import { FieldGrid, SettingInput } from "./SettingFields";

const TourneySetting = () => (
  <CJoliCard className="flex flex-col gap-3 p-3 md:p-4">
    <CJoliTitle>Tourney</CJoliTitle>
    <FieldGrid>
      <SettingInput label="Tournify" name="tournify" />
      <SettingInput label="Name" name="name" />
      <SettingInput label="Season" name="season" />
      <SettingInput label="Category" name="category" />
      <SettingInput label="Start Time" name="startTime" type="datetime-local" />
      <SettingInput label="End Time" name="endTime" type="datetime-local" />
      <SettingInput
        label="Display Time"
        name="displayTime"
        type="datetime-local"
      />
      <SettingInput
        label="Match Duration (min)"
        name="matchDuration"
        type="number"
      />
      <SettingInput label="Rule" name="rule" />
      <SettingInput label="WhatsappNumber" name="whatsappNumber" />
      <SettingInput label="WhatsappNotif" name="whatsappNotif" />
    </FieldGrid>
  </CJoliCard>
);

export default TourneySetting;
