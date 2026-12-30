import { Button } from "@heroui/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import CJoliCard from "../../components/CJoliCard";
import CJoliTabs from "../../components/CJoliTabs";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import { Phase } from "../../models";
import EventsSetting from "./EventsSetting";
import {
  DeleteButton,
  FieldGrid,
  SettingHeader,
  SettingInput,
} from "./SettingFields";
import SquadsSetting from "./SquadsSetting";

const PhasesSetting = () => {
  const { tourney } = useSetting();
  const { t } = useTranslation();
  const { setShow: showAddPhase } = useModal("addPhase");
  const { setShowWithData: showConfirmDelete } =
    useModal<Phase>("confirmDeletePhase");
  const { setShowWithData: showAddSquad } = useModal<Phase>("addSquad");
  const [phaseId, setPhaseId] = useState("");

  const index = Math.max(
    tourney.phases.findIndex((p) => `${p.id}` == phaseId),
    0,
  );
  const phase = tourney.phases[index];

  return (
    <CJoliCard className="flex flex-col gap-3 p-3 md:p-4">
      <SettingHeader
        title={t("setting.phaseList", "Phases")}
        add={t("setting.addPhase", "Add a phase")}
        onAdd={() => showAddPhase(true)}
      />
      {phase && (
        <>
          <CJoliTabs
            tabs={tourney.phases.map((p) => ({ id: `${p.id}`, label: p.name }))}
            active={`${phase.id}`}
            onSelect={setPhaseId}
          />
          {/* the key gives new fields to each phase */}
          <div key={phase.id} className="flex flex-col gap-4">
            <FieldGrid>
              <SettingInput
                label={t("setting.name", "Name")}
                name={`phases.${index}.name`}
              />
              <div className="flex gap-2 sm:mt-7">
                <Button onPress={() => showAddSquad(true, phase)}>
                  {t("setting.addSquad", "Add a squad")}
                </Button>
                <DeleteButton
                  label={`${t("button.delete", "Delete")} ${phase.name}`}
                  testId="deletePhase"
                  onPress={() => showConfirmDelete(true, phase)}
                />
              </div>
            </FieldGrid>
            <SquadsSetting indexPhase={index} />
            <EventsSetting indexPhase={index} />
          </div>
        </>
      )}
    </CJoliCard>
  );
};

export default PhasesSetting;
