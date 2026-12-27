import { ChevronRight } from "react-bootstrap-icons";
import { animateScroll } from "react-scroll";
import { useNavigate } from "react-router-dom";
import { usePath } from "../hooks/useUid";
import { useCJoli } from "../hooks/useCJoli";
import { Team } from "../models";
import IconButton from "./IconButton";

interface ButtonTeamProps {
  team: Team;
}

const ButtonTeam = ({ team }: ButtonTeamProps) => {
  const navigate = useNavigate();
  const path = usePath();
  const { getTeamName } = useCJoli();

  return (
    <IconButton
      label={getTeamName(team)}
      onClick={() => {
        navigate(`${path}team/${team.id}`);
        animateScroll.scrollToTop();
      }}
    >
      <span className="flex size-7 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <ChevronRight size={14} strokeWidth={1} stroke="currentColor" />
      </span>
    </IconButton>
  );
};

export default ButtonTeam;
