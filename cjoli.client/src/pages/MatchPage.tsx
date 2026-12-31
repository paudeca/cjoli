import { Button } from "@heroui/react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import ButtonLoading from "../components/ButtonLoading";
import CJoliCard from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import Loading from "../components/Loading";
import { useApi } from "../hooks/useApi";
import { useCJoli } from "../hooks/useCJoli";
import { useMatch } from "../hooks/useMatch";
import { useModal } from "../hooks/useModal";
import { useServer } from "../hooks/useServer";
import { useToast } from "../hooks/useToast";
import useUid from "../hooks/useUid";
import { useUser } from "../hooks/useUser";
import ConfirmationModal from "../modals/ConfirmationModal";
import { Match, MatchEvent, MatchEventType } from "../models";
import * as cjoliService from "../services/cjoliService";
import BeforeMatch from "./match/BeforeMatch";
import ClearMatchButton from "./match/ClearMatchButton";
import CompareTeams from "./match/CompareTeams";
import MatchEventList from "./match/MatchEventList";
import MatchEventModal from "./match/MatchEventModal";
import MatchForecasts from "./match/MatchForecasts";
import { isLiveMatch } from "./match/matchSheet";
import ScoreBoard from "./match/ScoreBoard";
import ScoreProposal from "./match/ScoreProposal";
import ShareMatchButton from "./match/ShareMatchButton";
import WinnerNote from "./match/WinnerNote";
import { EVENT_ICONS, useEventLabel } from "./match/useEventLabel";

const TEAM_EVENTS: MatchEventType[] = ["Goal", "Penalty"];

const MatchSheet = ({ match }: { match: Match }) => {
  const { loadRanking, tourney } = useCJoli();
  const { isAdmin, canScore } = useUser();
  const uid = useUid();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { saveMatch, clearMatch } = useMatch(uid);
  const { setShow } = useModal("matchEvent");
  const { setShowWithData: confirmRemove } =
    useModal<MatchEvent>("removeMatchEvent");
  // key: a new form each time, without the values of the previous event
  const [edited, setEdited] = useState<{
    key: number;
    event: Partial<MatchEvent>;
  }>({ key: 0, event: { type: "Goal", team: "A" } });
  const eventLabel = useEventLabel(match);

  // Tournify gives the final score, maybe before the sheet is complete
  const canEdit = canScore && (!match.done || !!tourney?.tournify);
  const edit = (event: Partial<MatchEvent>) => {
    setEdited(({ key }) => ({ key: key + 1, event }));
    setShow(true);
  };
  const add = (type: MatchEventType, team?: "A" | "B") =>
    edit({
      type,
      team,
      // the events are sorted by minute
      minute: match.matchEvents?.at(-1)?.minute ?? 0,
    });

  const showError = () =>
    showToast(
      "danger",
      t("matchSheet.error", "Not saved, check the connection and try again"),
    );
  const remove = async (event: MatchEvent) => {
    try {
      loadRanking(await cjoliService.removeMatchEvent(uid, match.id, event.id));
      return true;
    } catch {
      showError();
      return false;
    }
  };

  return (
    <CJoliSection>
      <CJoliCard className="flex flex-col gap-4 p-3 md:p-4">
        <ScoreBoard match={match} canEdit={canEdit}>
          {(team) =>
            TEAM_EVENTS.map((type) => (
              <Button
                key={type}
                size="lg"
                variant={type == "Goal" ? "primary" : "outline"}
                className="w-full"
                aria-label={eventLabel({ type, team })}
                data-testid={`add-${type}-${team}`}
                onPress={() => add(type, team)}
              >
                <span aria-hidden>{EVENT_ICONS[type]}</span>
                {type == "Goal" && t("matchSheet.goal", "Goal")}
                {type == "Penalty" && t("matchSheet.penalty", "Penalty")}
              </Button>
            ))
          }
        </ScoreBoard>
        {canEdit && !match.done && !isLiveMatch(match) && (
          <div className="flex justify-center">
            <ButtonLoading
              onClick={() =>
                cjoliService
                  .saveMatchEvent(uid, match.id, {
                    id: 0,
                    type: "Start",
                    minute: 0,
                  })
                  .then(loadRanking)
                  .catch(showError)
              }
            >
              <span aria-hidden>{EVENT_ICONS.Start}</span>
              {t("matchSheet.startButton", "Start the match")}
            </ButtonLoading>
          </div>
        )}
        <WinnerNote match={match} />
        {!match.done && !isLiveMatch(match) && <BeforeMatch match={match} />}
        <CompareTeams match={match} />
        <MatchForecasts match={match} />
        <ScoreProposal match={match} />
        {canEdit && (
          <Button
            variant="outline"
            className="w-full"
            onPress={() => add("Note")}
          >
            <span aria-hidden>{EVENT_ICONS.Note}</span>
            <Trans i18nKey="matchSheet.note">Note</Trans>
          </Button>
        )}
        {isAdmin && !canScore && (
          <p className="text-center text-gray-600">
            <Trans i18nKey="matchSheet.simulation">
              Turn off the simulation to fill in the sheet
            </Trans>
          </p>
        )}
        <MatchEventList
          match={match}
          canEdit={canEdit}
          onEdit={edit}
          onRemove={(event) => confirmRemove(true, event)}
        />
        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="outline" onPress={() => navigate(-1)}>
            <ArrowLeft /> <Trans i18nKey="button.back">Back</Trans>
          </Button>
          <ShareMatchButton match={match} />
          {canScore && <ClearMatchButton match={match} onError={showError} />}
          {canScore && (
            <ButtonLoading
              onClick={() =>
                (match.done ? clearMatch(match) : saveMatch(match)).catch(
                  showError,
                )
              }
            >
              {match.done
                ? t("matchSheet.reopen", "Reopen the match")
                : t("matchSheet.finish", "Finish the match")}
            </ButtonLoading>
          )}
        </div>
      </CJoliCard>
      <MatchEventModal
        key={edited.key}
        match={match}
        event={edited.event}
        title={eventLabel({
          type: edited.event.type!,
          team: edited.event.team,
        })}
      />
      <ConfirmationModal<MatchEvent>
        id="removeMatchEvent"
        title={t("button.delete", "Delete")}
        message={(event) => `${event.minute}' ${eventLabel(event)}`}
        onConfirm={remove}
      />
    </CJoliSection>
  );
};

const MatchPage = () => {
  const { matches } = useCJoli("match");
  const { sendMessage, register } = useServer();
  const { getRanking } = useApi();
  const uid = useUid();
  const { matchId } = useParams();
  const { isLoading, isFetching, refetch } = useQuery(getRanking(uid));

  useEffect(() => {
    !isFetching && sendMessage({ type: "selectTourney", uid });
  }, [uid, isFetching, sendMessage]);

  useEffect(() => {
    register("updateRanking", async () => {
      refetch();
    });
  }, [register, refetch]);

  const match = matches.find((m) => m.id == parseInt(matchId!));
  return (
    <Loading ready={!isLoading}>
      {match ? (
        <MatchSheet key={match.id} match={match} />
      ) : (
        <CJoliSection>
          <CJoliCard className="p-3">
            <Trans i18nKey="matchSheet.notFound">Match not found</Trans>
          </CJoliCard>
        </CJoliSection>
      )}
    </Loading>
  );
};

export default MatchPage;
