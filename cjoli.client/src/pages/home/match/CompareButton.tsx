import { ArrowsCollapseVertical } from "react-bootstrap-icons";
import TeamTable from "../team/TeamTable";
import { Squad, Team } from "../../../models";
import { useTranslation } from "react-i18next";
import CJoliPopover from "../../../components/CJoliPopover";

interface CompareButtonProps {
  team: Team;
  teamB: Team;
  squad?: Squad;
}

const CompareButton = ({ team, teamB, squad }: CompareButtonProps) => {
  const { t } = useTranslation();
  const label = t("match.compare", "Compare");
  return (
    <CJoliPopover
      label={label}
      title={label}
      trigger={<ArrowsCollapseVertical size={20} />}
      className="size-10 rounded-full text-gray-500 hover:text-black md:size-8"
    >
      <TeamTable team={team} teamB={teamB} squad={squad} />
    </CJoliPopover>
  );
};

export default CompareButton;
