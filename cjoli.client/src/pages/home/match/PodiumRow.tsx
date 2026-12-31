import { useState } from "react";
import TeamName from "../../../components/TeamName";
import TeamSelect from "../../../components/TeamSelect";
import { useCJoli } from "../../../hooks/useCJoli";
import { useMatch } from "../../../hooks/useMatch";
import useUid from "../../../hooks/useUid";
import { useUser } from "../../../hooks/useUser";
import { EventPhase } from "../../../models";
import ScoreButton from "./ScoreButton";

const PLACES = [
  { key: "first", icon: "🥇" },
  { key: "second", icon: "🥈" },
  { key: "third", icon: "🥉" },
] as const;

// the podium of a contest, with its entry for an admin
const PodiumRow = ({ event }: { event: EventPhase }) => {
  const { teams } = useCJoli();
  const { updateEvent } = useMatch(useUid());
  const { isAdmin, isTable } = useUser();
  const canEdit = isAdmin || isTable;
  const datas: {
    first?: number;
    second?: number;
    third?: number;
    done: boolean;
  } = event.datas ? JSON.parse(event.datas) : { done: false };
  const [selected, setSelected] = useState(datas);

  return (
    <div className="mt-2 flex flex-col gap-2 md:flex-row md:items-center">
      {PLACES.map(({ key, icon }) => (
        <div key={key} className="flex min-w-0 flex-1 items-center gap-2">
          <span>{icon}</span>
          {canEdit && !datas.done ? (
            <div className="min-w-0 flex-1 text-left">
              <TeamSelect
                value={selected[key]}
                teams={teams ?? []}
                onChangeTeam={(team) =>
                  setSelected({ ...selected, [key]: team?.id })
                }
                isClearable
              />
            </div>
          ) : (
            <TeamName teamId={datas[key]} hideFavorite />
          )}
        </div>
      ))}
      {canEdit && (
        <ScoreButton
          action={datas.done ? "remove" : "save"}
          id={`event-${event.id}`}
          onClick={() =>
            updateEvent(
              event,
              datas.done
                ? { first: 0, second: 0, third: 0, done: false }
                : { ...selected, done: true },
            )
          }
        />
      )}
    </div>
  );
};

export default PodiumRow;
