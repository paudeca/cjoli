import { Button } from "@heroui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import ButtonLoading from "../components/ButtonLoading";
import CJoliSection from "../components/CJoliSection";
import CJoliTabs from "../components/CJoliTabs";
import Loading from "../components/Loading";
import { SettingProvider } from "../contexts/SettingContext";
import { useApi } from "../hooks/useApi";
import { useCJoli } from "../hooks/useCJoli";
import { useToast } from "../hooks/useToast";
import useUid from "../hooks/useUid";
import { useUser } from "../hooks/useUser";
import AddEventModal from "./setting/AddEventModal";
import AddMatchModal from "./setting/AddMatchModal";
import AddPhaseModal from "./setting/AddPhaseModal";
import AddPositionModal from "./setting/AddPositionModal";
import AddRankModal from "./setting/AddRankModal";
import AddSquadModal from "./setting/AddSquadModal";
import AddTeamModal from "./setting/AddTeamModal";
import DeleteTourney from "./setting/DeleteTourney";
import LeaveModal from "./setting/LeaveModal";
import LinksSetting from "./setting/LinksSetting";
import PhasesSetting from "./setting/PhasesSetting";
import RanksSetting from "./setting/RanksSetting";
import SettingModals from "./setting/SettingModals";
import TeamsSetting from "./setting/TeamsSetting";
import TourneySetting from "./setting/TourneySetting";
import { useAddSetting } from "./setting/useAddSetting";
import { useSettingForm } from "./setting/useSettingForm";

const SettingPage = () => {
  const { tourney } = useCJoli("setting");
  const { isRootAdmin } = useUser();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const { getRanking, removeTourney, synchroTourney } = useApi();
  const uid = useUid();
  const [tab, setTab] = useState("tourney");
  const { isLoading } = useQuery(getRanking(uid));
  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    hasChanges,
    save,
    saveBefore,
    run,
  } = useSettingForm(tourney);
  const add = useAddSetting(save);
  const { mutateAsync: doRemoveTourney } = useMutation(removeTourney(uid));
  const { mutateAsync: doSynchro } = useMutation(synchroTourney(uid));

  if (!tourney) {
    return <Loading ready={false}>wait</Loading>;
  }

  return (
    <Loading ready={!isLoading}>
      <SettingProvider
        tourney={tourney}
        register={register}
        setValue={setValue}
        control={control}
        save={save}
        saveBefore={saveBefore}
      >
        <CJoliSection>
          <CJoliTabs
            tabs={[
              { id: "tourney", label: t("menu.tourney", "Tourney") },
              { id: "teams", label: t("setting.teams", "Teams") },
              {
                id: "phases",
                label: t("setting.phases", "Phases and matches"),
              },
              { id: "links", label: t("setting.links", "Score links") },
              { id: "ranks", label: t("setting.ranks", "Final ranking") },
            ]}
            active={tab}
            onSelect={setTab}
          />
          <form
            onSubmit={handleSubmit(async () => {
              await save();
            })}
            className="flex flex-col gap-4"
          >
            {tab == "tourney" && (
              <>
                <TourneySetting />
                {isRootAdmin && (
                  <DeleteTourney
                    onRemove={() =>
                      run(async () => {
                        // nothing left to save
                        reset();
                        await doRemoveTourney();
                      })
                    }
                  />
                )}
              </>
            )}
            {tab == "teams" && <TeamsSetting />}
            {tab == "phases" && <PhasesSetting />}
            {tab == "links" && <LinksSetting />}
            {tab == "ranks" && <RanksSetting />}
            {/* always visible, above the menu on mobile */}
            <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 mx-auto flex flex-wrap items-center justify-center gap-2 rounded-3xl border border-border bg-white p-2 shadow-lg md:bottom-4">
              {hasChanges && (
                <span role="status" className="px-2 font-semibold text-red-700">
                  {t("setting.unsaved", "Changes not saved")}
                </span>
              )}
              <Button type="submit" className="min-w-32">
                {t("button.save", "Save")}
              </Button>
              {tourney.tournify && (
                <ButtonLoading
                  onClick={async () => {
                    (await saveBefore(doSynchro)) &&
                      showToast(
                        "success",
                        t("setting.synchroDone", "Synchronization done"),
                      );
                  }}
                >
                  {t("setting.synchronize", "Synchronize")}
                </ButtonLoading>
              )}
            </div>
          </form>

          <AddTeamModal onAddTeam={add.addTeam} />
          <AddPhaseModal onAddPhase={add.addPhase} />
          <AddSquadModal onAddSquad={add.addSquad} />
          <AddPositionModal onAddPosition={add.addPosition} />
          <AddMatchModal onAddMatch={add.addMatch} />
          <AddRankModal onAddRank={add.addRank} />
          <AddEventModal onAddEvent={add.addEvent} />
          <SettingModals />
          <LeaveModal hasChanges={hasChanges} />
        </CJoliSection>
      </SettingProvider>
    </Loading>
  );
};

export default SettingPage;
