import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import CJoliModal, { Field } from "../../../components/CJoliModal";
import { useCJoli } from "../../../hooks/useCJoli";
import { useToast } from "../../../hooks/useToast";
import useUid from "../../../hooks/useUid";
import { Team, TeamPlayer } from "../../../models";
import { useUser } from "../../../hooks/useUser";
import * as cjoliService from "../../../services/cjoliService";
import { toNumber } from "../../match/matchSheet";

interface TeamPlayerModalProps {
  team: Team;
  player: Partial<TeamPlayer>;
}

const TeamPlayerModal = ({ team, player }: TeamPlayerModalProps) => {
  const { loadRanking } = useCJoli();
  const { showToast } = useToast();
  const uid = useUid();
  const { t } = useTranslation();
  const { isAdmin } = useUser();
  const isNew = !player.id;

  const { data: players = [] } = useQuery({
    queryKey: ["getPlayers", uid, team.roster],
    queryFn: () => cjoliService.getPlayers(uid),
    enabled: isAdmin,
  });
  const others = players.filter(
    ({ id }) => !team.roster?.some((p) => p.playerId == id),
  );

  const allFields: Field<TeamPlayer>[] = [
    {
      id: "name",
      label:
        isNew && others.length > 0
          ? t("team.player.newName", "Or new player (name)")
          : t("team.form.name", "Name"),
      type: "text",
      required: !isNew,
    },
    {
      id: "number",
      label: t("team.player.number", "Usual number"),
      type: "number",
      required: true,
    },
    {
      id: "tourneyNumber",
      label: t(
        "team.player.tourneyNumber",
        "Number for this tourney (if different)",
      ),
      type: "number",
    },
    {
      id: "endDate",
      label: t(
        "team.player.endDate",
        "End date (not proposed to the next tourneys)",
      ),
      type: "date",
    },
  ];
  // the other fields are shared with the other tourneys
  const linkFields = isNew ? ["name", "number"] : ["tourneyNumber"];
  const fields = allFields.filter(
    ({ id }) => isAdmin || linkFields.includes(id),
  );
  if (isNew && others.length > 0) {
    fields.unshift({
      id: "playerId",
      label: t("team.player.existing", "Player of another team"),
      type: "select",
      options: others.map(({ id, name, teams }) => ({
        value: id,
        label: `${name} (${teams.join(", ")})`,
      })),
    });
  }

  const onSubmit = async (data: TeamPlayer) => {
    if (!data.playerId && !data.name?.trim()) {
      showToast(
        "danger",
        t("team.player.noName", "Choose a player or type a name"),
      );
      return false;
    }
    try {
      loadRanking(
        await cjoliService.saveTeamPlayer(uid, team.id, {
          id: player.id ?? 0,
          playerId: data.playerId ?? 0,
          name: data.name ?? "",
          number: Number(data.number),
          tourneyNumber: toNumber(data.tourneyNumber),
          isAbsent: player.isAbsent ?? false,
          endDate: data.endDate,
        }),
      );
      return true;
    } catch {
      showToast(
        "danger",
        t("team.player.error", "Not saved: is the number already used?"),
      );
      return false;
    }
  };

  return (
    <CJoliModal<TeamPlayer>
      id="teamPlayer"
      title={isNew ? t("team.player.add", "Add a player") : (player.name ?? "")}
      fields={fields}
      onSubmit={onSubmit}
      values={player}
    />
  );
};

export default TeamPlayerModal;
