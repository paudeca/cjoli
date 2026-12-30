import { useMutation } from "@tanstack/react-query";
import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useApi } from "../../hooks/useApi";
import { useSetting } from "../../hooks/useSetting";
import useUid from "../../hooks/useUid";
import ConfirmationModal from "../../modals/ConfirmationModal";
import {
  EventPhase,
  Match,
  Phase,
  Position,
  Rank,
  Squad,
  Team,
} from "../../models";

interface PhaseSquad {
  phase: Phase;
  squad: Squad;
}

interface ConfirmDeleteProps<T> {
  id: string;
  getName: (data: T) => ReactNode;
  onRemove: (data: T) => Promise<unknown>;
}

const ConfirmDelete = <T,>({
  id,
  getName,
  onRemove,
}: ConfirmDeleteProps<T>) => {
  const { t } = useTranslation();
  const { saveBefore } = useSetting();
  return (
    <ConfirmationModal<T>
      id={id}
      title={t("button.delete", "Delete")}
      message={(data) => (
        <>
          {t("setting.confirmDelete", "Delete for good:")}{" "}
          <b>{getName(data)}</b>
        </>
      )}
      onConfirm={(data) => saveBefore(() => onRemove(data))}
    />
  );
};

const SettingModals = () => {
  const uid = useUid();
  const { tourney } = useSetting();
  const api = useApi();
  const { mutateAsync: removeTeam } = useMutation(api.removeTeam(uid));
  const { mutateAsync: removePhase } = useMutation(api.removePhase(uid));
  const { mutateAsync: removeSquad } = useMutation(api.removeSquad(uid));
  const { mutateAsync: removePosition } = useMutation(api.removePosition(uid));
  const { mutateAsync: removeMatch } = useMutation(api.removeMatch(uid));
  const { mutateAsync: removeRank } = useMutation(api.removeRank(uid));
  const { mutateAsync: removeEvent } = useMutation(api.removeEvent(uid));

  const getPositionName = (squad: Squad, value?: number) => {
    const position = squad.positions.find((p) => p.value == value);
    return (
      tourney.teams.find((t) => t.id == position?.teamId)?.name ??
      position?.name ??
      value
    );
  };

  return (
    <>
      <ConfirmDelete<Team>
        id="confirmDeleteTeam"
        getName={(team) => team.name}
        onRemove={removeTeam}
      />
      <ConfirmDelete<Phase>
        id="confirmDeletePhase"
        getName={(phase) => phase.name}
        onRemove={removePhase}
      />
      <ConfirmDelete<PhaseSquad>
        id="confirmDeleteSquad"
        getName={({ squad }) => squad.name}
        onRemove={removeSquad}
      />
      <ConfirmDelete<PhaseSquad & { position: Position }>
        id="confirmDeletePosition"
        getName={({ position, squad }) =>
          position.name || getPositionName(squad, position.value)
        }
        onRemove={removePosition}
      />
      <ConfirmDelete<PhaseSquad & { match: Match }>
        id="confirmDeleteMatch"
        getName={({ match, squad }) =>
          `${getPositionName(squad, match.positionA)} - ${getPositionName(squad, match.positionB)}`
        }
        onRemove={removeMatch}
      />
      <ConfirmDelete<Rank>
        id="confirmDeleteRank"
        getName={(rank) => rank.order}
        onRemove={removeRank}
      />
      <ConfirmDelete<{ event: EventPhase; phase: Phase }>
        id="confirmDeleteEvent"
        getName={({ event }) => event.name}
        onRemove={removeEvent}
      />
    </>
  );
};

export default SettingModals;
