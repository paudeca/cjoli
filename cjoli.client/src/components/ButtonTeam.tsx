import { CaretRight } from "react-bootstrap-icons";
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
      <CaretRight />
    </IconButton>
  );
};

export default ButtonTeam;
