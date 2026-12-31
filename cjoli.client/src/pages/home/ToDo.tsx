import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Images } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import ButtonLoading from "../../components/ButtonLoading";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import { useCJoli } from "../../hooks/useCJoli";
import { useToast } from "../../hooks/useToast";
import useUid, { usePath } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import * as settingService from "../../services/settingService";
import EventsToDo from "./EventsToDo";
import ScoreCards from "./ScoreCards";
import { useEventsToDo, useScoresToDo } from "./useScoresToDo";

const useAdminToDo = () => {
  const uid = useUid();
  const { tourney } = useCJoli();
  const { isAdmin } = useUser();
  // dataUpdatedAt: also displays the matches finished since
  const { data, dataUpdatedAt, refetch } = useQuery({
    queryKey: ["toDo", uid],
    queryFn: () => settingService.getToDo(uid),
    enabled: isAdmin && !!uid,
    refetchInterval: 60000,
  });
  return {
    refetch,
    dataUpdatedAt,
    waitingPhotos: data?.waitingPhotos ?? 0,
    lastSynchro: data?.lastSynchro,
    hasTournify: !!data && !!tourney?.tournify,
    // the listeners of the server stop with the tourney
    isSynchroMissing:
      !!data &&
      !!tourney?.tournify &&
      !data.lastSynchro &&
      !dayjs(tourney.endTime).isBefore(dayjs()),
  };
};

const LastSynchro = ({
  time,
  onDone,
}: {
  time?: string | null;
  onDone: () => Promise<unknown>;
}) => {
  const uid = useUid();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const synchronize = async () => {
    try {
      await settingService.synchroTourney(uid);
      await onDone();
    } catch {
      showToast("danger", t("setting.synchroError", "Synchronization failed"));
    }
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span>
        {t("toDo.synchro", "Last synchronization with Tournify")} :{" "}
        <b>
          {time
            ? dayjs(time).format("dddd LT")
            : t("toDo.noSynchro", "nothing received")}
        </b>
      </span>
      <ButtonLoading onClick={synchronize}>
        {t("setting.synchronize", "Synchronize")}
      </ButtonLoading>
    </div>
  );
};

// hidden when nothing waits for the visitor
const ToDo = () => {
  const { toDo, sent } = useScoresToDo();
  const admin = useAdminToDo();
  const { tourney } = useCJoli();
  const { isAdmin, isTable } = useUser();
  const expected = useEventsToDo();
  const events = isAdmin || isTable ? expected : [];
  const path = usePath();
  const { t } = useTranslation();
  if (
    toDo.length + sent.length + events.length + admin.waitingPhotos == 0 &&
    !admin.isSynchroMissing
  ) {
    return null;
  }
  return (
    <CJoliSection data-testid="toDo">
      <CJoliCard className="flex flex-col gap-3 p-3 md:p-4">
        <CJoliTitle>
          <Trans i18nKey="toDo.title">To do</Trans>
        </CJoliTitle>
        <ScoreCards
          title={
            tourney?.tournify
              ? t("toDo.missing", "Scores not received from Tournify")
              : t("proposal.toDo", "Scores to fill in")
          }
          matches={toDo}
        />
        <ScoreCards
          title={t("proposal.sentList", "Scores sent")}
          matches={sent}
        />
        <EventsToDo events={events} />
        {admin.waitingPhotos > 0 && (
          <Link
            to={`${path}gallery/waiting`}
            className="flex min-h-10 items-center gap-2 font-semibold text-team-title underline"
          >
            <Images aria-hidden />
            {t("toDo.photos", {
              count: admin.waitingPhotos,
              defaultValue_one: "{{count}} photo to validate",
              defaultValue_other: "{{count}} photos to validate",
            })}
          </Link>
        )}
        {admin.hasTournify && (
          <LastSynchro time={admin.lastSynchro} onDone={admin.refetch} />
        )}
      </CJoliCard>
    </CJoliSection>
  );
};

export default ToDo;
