import { ArrowsCollapseVertical } from "react-bootstrap-icons";
import TeamTable from "../team/TeamTable";
import { Squad, Team } from "../../../models";
import { useTranslation } from "react-i18next";
import CJoliPopover from "../../../components/CJoliPopover";

interface CompareButtonProps {
  team: Team;
  teamB: Team;
  squad?: Squad;
  hasText?: boolean;
}

const CompareButton = ({
  team,
  teamB,
  squad,
  hasText,
}: CompareButtonProps) => {
  const { t } = useTranslation();
  const label = t("match.compare", "Compare");
  return (
    <CJoliPopover
      label={label}
      title={label}
      trigger={
        <>
          <ArrowsCollapseVertical size={20} />
          {hasText && label}
        </>
      }
      className={
        hasText
          ? "h-10 gap-2 self-center rounded-full px-4 font-semibold text-gray-700 hover:bg-black/5"
          : "size-10 rounded-full text-gray-500 hover:text-black md:size-8"
      }
    >
      <TeamTable team={team} teamB={teamB} squad={squad} />
    </CJoliPopover>
  );
};

export default CompareButton;
