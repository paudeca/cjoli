import { Button } from "@heroui/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import CJoliCard from "../../components/CJoliCard";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import ReplaceTeamModal from "../../modals/ReplaceTeamModal";
import TeamModal from "../../modals/TeamModal";
import { Team } from "../../models";
import { DeleteButton, SettingHeader } from "./SettingFields";

const Logo = ({ src }: { src?: string }) =>
  src && <img src={src} alt="" className="size-8 shrink-0 object-contain" />;

const TeamsSetting = () => {
  const { tourney } = useSetting();
  const { t } = useTranslation();
  const { setShow: showTeam } = useModal("team");
  const { setShowWithData: showConfirmDeleteTeam } =
    useModal<Team>("confirmDeleteTeam");
  const { setShow: showReplaceTeam } = useModal("replaceTeam");
  const { setShow: showAddTeam } = useModal("addTeam");
  // edited or replaced team
  const [team, setTeam] = useState<Team>();

  return (
    <CJoliCard className="flex flex-col gap-3 p-3 md:p-4">
      <SettingHeader
        title={t("setting.teams", "Teams")}
        add={t("setting.addTeam", "Add a team")}
        onAdd={() => showAddTeam(true)}
      />
      <ul className="divide-y divide-separator">
        {tourney.teams.map((team) => (
          <li
            key={team.id}
            className="flex flex-wrap items-center justify-end gap-2 py-2"
          >
            <button
              type="button"
              className="flex min-h-10 min-w-0 flex-[1_0_12rem] cursor-pointer items-center gap-2 rounded-lg text-left hover:bg-black/5"
              onClick={() => {
                setTeam(team);
                showTeam(true);
              }}
            >
              <Logo src={team.logo} />
              <span className="min-w-0 break-words">
                {team.name}
                {team.datas?.name && ` (${team.datas.name})`}
              </span>
              <Logo src={team.datas?.logo} />
            </button>
            <Button
              variant="outline"
              onPress={() => {
                setTeam(team);
                showReplaceTeam(true);
              }}
            >
              {t("setting.replace", "Replace")}
            </Button>
            <DeleteButton
              label={`${t("button.delete", "Delete")} ${team.name}`}
              testId="deleteTeam"
              onPress={() => showConfirmDeleteTeam(true, team)}
            />
          </li>
        ))}
      </ul>
      <TeamModal team={team} />
      <ReplaceTeamModal team={team} />
    </CJoliCard>
  );
};

export default TeamsSetting;
