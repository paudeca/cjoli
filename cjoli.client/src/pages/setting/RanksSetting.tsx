import { useTranslation } from "react-i18next";
import CJoliCard from "../../components/CJoliCard";
import Collapsible from "../../components/Collapsible";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import { Rank } from "../../models";
import PhaseSquadFields from "./PhaseSquadFields";
import { DeleteButton, SettingHeader } from "./SettingFields";

const RanksSetting = () => {
  const { tourney } = useSetting();
  const { t } = useTranslation();
  const { setShow: showAddRank } = useModal("addRank");
  const { setShowWithData: showConfirmDelete } =
    useModal<Rank>("confirmDeleteRank");

  const getLabel = (rank: Rank) => {
    const phase = tourney.phases.find((p) => p.id == rank.phaseId);
    const squad = phase?.squads.find((s) => s.id == rank.squadId);
    return `${rank.order} - ${phase?.name} - ${squad?.name} - ${t("setting.place", "Place")} ${rank.value}`;
  };

  return (
    <CJoliCard className="flex flex-col gap-2 p-3 md:p-4">
      <SettingHeader
        title={t("setting.ranks", "Final ranking")}
        add={t("setting.addRank", "Add a rank")}
        onAdd={() => showAddRank(true)}
      />
      {tourney.ranks.map((rank, i) => (
        <Collapsible key={rank.id} title={getLabel(rank)}>
          <PhaseSquadFields name={`ranks.${i}`} isRequired />
          <DeleteButton
            label={t("button.delete", "Delete")}
            testId="deleteRank"
            onPress={() => showConfirmDelete(true, rank)}
          />
        </Collapsible>
      ))}
    </CJoliCard>
  );
};

export default RanksSetting;
