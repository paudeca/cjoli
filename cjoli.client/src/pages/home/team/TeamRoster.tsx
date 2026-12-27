import { Button } from "@heroui/react";
import dayjs from "dayjs";
import { useState } from "react";
import { PencilSquare, Trash } from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import IconButton from "../../../components/IconButton";
import { useCJoli } from "../../../hooks/useCJoli";
import { useModal } from "../../../hooks/useModal";
import { useToast } from "../../../hooks/useToast";
import useUid from "../../../hooks/useUid";
import { useUser } from "../../../hooks/useUser";
import ConfirmationModal from "../../../modals/ConfirmationModal";
import { Team, TeamPlayer } from "../../../models";
import * as cjoliService from "../../../services/cjoliService";
import { isActivePlayer } from "../../match/matchSheet";
import TeamPlayerModal from "./TeamPlayerModal";

interface PlayerRowProps {
  player: TeamPlayer;
  isActive: boolean;
  onPresent: (isPresent: boolean) => Promise<void>;
  onEdit: () => void;
  onRemove?: () => void;
}

const PlayerRow = ({
  player,
  isActive,
  onPresent,
  onEdit,
  onRemove,
}: PlayerRowProps) => {
  const { t } = useTranslation();
  // shown at once, while it is being saved
  const [pending, setPending] = useState<boolean>();
  const change = async (isPresent: boolean) => {
    setPending(isPresent);
    await onPresent(isPresent);
    setPending(undefined);
  };
  return (
    <li
      data-testid={`roster-${player.id}`}
      className={`flex items-center gap-2 py-1 ${isActive ? "" : "text-gray-500"}`}
    >
      <label
        className={`flex min-h-10 min-w-0 flex-1 items-center gap-3 ${isActive ? "cursor-pointer" : ""}`}
      >
        <input
          type="checkbox"
          className="size-6 shrink-0 accent-accent"
          checked={isActive && (pending ?? !player.isAbsent)}
          disabled={!isActive || pending !== undefined}
          onChange={(e) => change(e.target.checked)}
        />
        <b className="w-8 shrink-0 text-right">
          {player.tourneyNumber ?? player.number}
        </b>
        <span className="min-w-0 break-words">
          {player.name}
          {player.endDate && (
            <span className="block text-sm text-gray-600">
              {t("team.player.until", "Until")}{" "}
              {dayjs(player.endDate).format("L")}
            </span>
          )}
        </span>
      </label>
      <IconButton
        label={`${t("button.edit", "Edit")} ${player.name}`}
        onClick={onEdit}
      >
        <PencilSquare size={18} />
      </IconButton>
      {onRemove && (
        <IconButton
          label={`${t("button.delete", "Delete")} ${player.name}`}
          className="text-red-600"
          onClick={onRemove}
        >
          <Trash size={18} />
        </IconButton>
      )}
    </li>
  );
};

// for the admins and the manager of the team: the permanent players, and who plays the tourney
const TeamRoster = ({ team }: { team: Team }) => {
  const { tourney, loadRanking } = useCJoli();
  const { isAdmin } = useUser();
  const { showToast } = useToast();
  const uid = useUid();
  const { t } = useTranslation();
  const { setShow } = useModal("teamPlayer");
  const { setShowWithData: confirmRemove } =
    useModal<TeamPlayer>("removeTeamPlayer");
  // key: a new form each time
  const [edited, setEdited] = useState<{
    key: number;
    player: Partial<TeamPlayer>;
  }>({ key: 0, player: {} });

  const isActive = (player: TeamPlayer) =>
    isActivePlayer(player, tourney?.startTime);
  const players = [...(team.roster ?? [])].sort(
    (a, b) => Number(isActive(b)) - Number(isActive(a)),
  );

  const edit = (player: Partial<TeamPlayer>) => {
    setEdited(({ key }) => ({ key: key + 1, player }));
    setShow(true);
  };
  const call = async (
    action: ReturnType<typeof cjoliService.saveTeamPlayer>,
  ) => {
    try {
      loadRanking(await action);
      return true;
    } catch {
      showToast(
        "danger",
        t("matchSheet.error", "Not saved, check the connection and try again"),
      );
      return false;
    }
  };

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-team-title">
          <Trans i18nKey="team.player.title">Permanent players</Trans>
        </h3>
        <Button size="sm" onPress={() => edit({})}>
          <Trans i18nKey="team.player.add">Add a player</Trans>
        </Button>
      </div>
      <p className="mt-1 text-sm text-gray-600">
        <Trans i18nKey="team.player.present">
          Tick the players present at this tourney
        </Trans>
      </p>
      <ul className="mt-2 divide-y divide-separator">
        {players.map((player) => (
          <PlayerRow
            key={player.id}
            player={player}
            isActive={isActive(player)}
            onPresent={async (isPresent) => {
              await call(
                cjoliService.saveTeamPlayer(uid, team.id, {
                  ...player,
                  isAbsent: !isPresent,
                }),
              );
            }}
            onEdit={() => edit(player)}
            onRemove={isAdmin ? () => confirmRemove(true, player) : undefined}
          />
        ))}
      </ul>
      <TeamPlayerModal key={edited.key} team={team} player={edited.player} />
      <ConfirmationModal<TeamPlayer>
        id="removeTeamPlayer"
        title={t("button.delete", "Delete")}
        message={(player) =>
          t("team.player.remove", {
            name: player.name,
            defaultValue:
              "Delete {{name}} and the stats in this team? If the player leaves, set an end date instead.",
          })
        }
        onConfirm={(player) =>
          call(cjoliService.removeTeamPlayer(uid, team.id, player.id))
        }
      />
    </div>
  );
};

export default TeamRoster;
