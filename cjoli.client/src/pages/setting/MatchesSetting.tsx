import dayjs from "dayjs";
import Collapsible from "../../components/Collapsible";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import { Match, Phase, Squad } from "../../models";
import { MATCH_TYPES } from "../../models/Match";
import {
  DeleteButton,
  FieldGrid,
  SettingInput,
  SettingSelect,
  SettingSwitch,
} from "./SettingFields";

interface MatchesSettingProps {
  squad: Squad;
  phase: Phase;
  path: `phases.${number}.squads.${number}`;
}

const TYPES: Partial<Record<string, string>> = {
  Final: "F",
  Semi: "S",
  Quarter: "Q",
  Match8: "M8-",
  Match16: "M16-",
  Match32: "M32-",
};

const getType = ({ matchType, matchOrder }: Match) => {
  const type = matchType && TYPES[matchType];
  return type ? `(${type}${matchOrder})` : "";
};

const compare = (a: Match, b: Match) =>
  a.time == b.time ? a.matchOrder - b.matchOrder : a.time < b.time ? -1 : 1;

const MatchesSetting = ({ squad, phase, path }: MatchesSettingProps) => {
  const { tourney } = useSetting();
  const { setShowWithData: showConfirmDelete } = useModal<{
    match: Match;
    squad: Squad;
    phase: Phase;
  }>("confirmDeleteMatch");

  const getLabel = (value?: number) => {
    const position = squad.positions.find((p) => p.value == value);
    return position && position.teamId > 0
      ? tourney.teams.find((t) => t.id == position.teamId)?.name
      : (position?.name ?? position?.value.toString());
  };

  // the fields need the index of the match before the sort
  const matches = squad.matches
    .map((match, index) => ({ match, index }))
    .sort((a, b) => compare(a.match, b.match));

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">Matches</h3>
      {matches.map(({ match, index }) => {
        const name = `${path}.matches.${index}` as const;
        return (
          <Collapsible
            key={match.id}
            title={
              <>
                <span className="block text-sm text-gray-500">
                  {dayjs(match.time).format("YYYY-MM-DD HH:mm")}
                  {match.location && ` · ${match.location}`} (id:{match.id})
                </span>
                {[match.name, getType(match)].filter(Boolean).join(" ")}{" "}
                {getLabel(match.positionA)} - {getLabel(match.positionB)}
              </>
            }
          >
            <FieldGrid>
              <SettingInput
                label="Time"
                name={`${name}.time`}
                type="datetime-local"
              />
              <SettingInput label="Location" name={`${name}.location`} />
              <SettingInput label="Name" name={`${name}.name`} />
              <SettingSwitch label="Shot" name={`${name}.shot`} />
              <SettingSelect
                label="Type"
                name={`${name}.matchType`}
                options={MATCH_TYPES.map((v) => ({ label: v, value: v }))}
                isClearable
              />
              <SettingInput
                label="Match order"
                name={`${name}.matchOrder`}
                type="number"
              />
            </FieldGrid>
            <DeleteButton
              label="Remove match"
              testId="deleteMatch"
              onPress={() => showConfirmDelete(true, { match, squad, phase })}
            />
          </Collapsible>
        );
      })}
    </div>
  );
};

export default MatchesSetting;
