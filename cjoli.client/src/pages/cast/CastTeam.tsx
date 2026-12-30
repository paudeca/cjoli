import { useCJoli } from "../../hooks/useCJoli";

// follows the size of the text, unlike TeamName
const CastTeam = ({
  positionId,
  isReversed,
  className = "",
}: {
  positionId: number;
  isReversed?: boolean;
  className?: string;
}) => {
  const { findTeam, getTeamInfo, getTeamLogo } = useCJoli();
  const logo = getTeamLogo(findTeam({ positionId }));
  return (
    <span
      className={`flex min-w-0 items-center gap-[0.4em] ${isReversed ? "flex-row-reverse text-right" : "text-left"} ${className}`}
    >
      {logo && (
        <img
          src={logo}
          alt=""
          className="size-[1.5em] shrink-0 object-contain"
        />
      )}
      <span className="line-clamp-2 max-md:line-clamp-3 min-w-0 pb-[0.1em] leading-[1.2] break-words">
        {getTeamInfo(positionId, undefined, false).name}
      </span>
    </span>
  );
};

export default CastTeam;
