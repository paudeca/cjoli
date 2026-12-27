import { Button } from "@heroui/react";
import CJoliCard, { CJoliTitle } from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import { useCJoli } from "../hooks/useCJoli";
import dayjs from "dayjs";
import { Clock, ClockHistory, PlusLg } from "react-bootstrap-icons";
import { Tourney } from "../models";
import React, { useEffect, useMemo } from "react";
import { Trans, useTranslation } from "react-i18next";
import TourneyCard from "./select/TourneyCard";
import { useUser } from "../hooks/useUser";
import AddItemModal from "../modals/AddItemModal";
import { useModal } from "../hooks/useModal";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useApi } from "../hooks/useApi";
import * as cjoliService from "../services/cjoliService";
import { useServer } from "../hooks/useServer";

const SelectPage = () => {
  const { tourneys, loadTeams } = useCJoli("welcome");
  const { t } = useTranslation();
  const { isRootAdmin } = useUser();
  const { sendMessage } = useServer();
  const { setShow: showAddTourney } = useModal("addTourney");
  const { getTourneys, saveTourney } = useApi();

  const { mutate: addTourney, isSuccess } = useMutation(saveTourney({}));
  useQuery(getTourneys({ enabled: isSuccess }));

  useEffect(() => {
    const call = async () => {
      const teams = await cjoliService.getTeams();
      teams.sort((a, b) => {
        if (a.id == 6) return -1;
        return a.name < b.name ? -1 : 1;
      });
      loadTeams(teams);
    };
    call();
  }, []);

  useEffect(() => {
    sendMessage({ type: "selectTourney", uid: "default" });
  }, [sendMessage]);

  const now = dayjs();

  const groups = useMemo(() => {
    const init: {
      type: "live" | "coming" | "past";
      title: string;
      icon: React.ReactNode;
      tourneys: Tourney[];
    }[] = [
      {
        type: "live",
        title: t("select.live", "Live"),
        icon: <span className="size-3 animate-pulse rounded-full bg-red-600" />,
        tourneys: [],
      },
      {
        type: "coming",
        title: t("select.coming", "Coming..."),
        icon: <Clock size="1rem" />,
        tourneys: [],
      },
      {
        type: "past",
        title: t("select.past", "Past"),
        icon: <ClockHistory size="1rem" />,
        tourneys: [],
      },
    ];
    return (tourneys ?? []).reduce((acc, t) => {
      const index =
        now > dayjs(t.endTime) ? 2 : now < dayjs(t.startTime) ? 1 : 0;
      acc[index].tourneys = [...acc[index].tourneys, t];
      return acc;
    }, init);
  }, [t, now, tourneys]);

  //invert order tourney in future
  groups[1].tourneys.sort((a, b) => (a.startTime < b.startTime ? -1 : 1));

  return (
    <CJoliSection>
      <CJoliCard className="flex flex-col gap-6 p-3 md:p-4">
        {groups
          .filter((group) => group.tourneys.length > 0)
          .map((group) => (
            <div key={group.type}>
              <CJoliTitle className="mb-3">
                {group.icon}
                {group.title}
              </CJoliTitle>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {group.tourneys.map((tourney) => (
                  <TourneyCard
                    key={tourney.id}
                    tourney={tourney}
                    isLive={group.type != "live"}
                  />
                ))}
              </div>
            </div>
          ))}
        {isRootAdmin && (
          <Button onPress={() => showAddTourney(true)}>
            <PlusLg />
            <Trans i18nKey="button.newTourney">New Tourney</Trans>
          </Button>
        )}
      </CJoliCard>
      <AddItemModal
        id="addTourney"
        title={t("select.addTourney", "Add Tourney")}
        fieldLabel="Id"
        onItemTeam={async (value) => {
          addTourney({ uid: value, name: value } as Tourney);
          return true;
        }}
      />
    </CJoliSection>
  );
};

export default SelectPage;
