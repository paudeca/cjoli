import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import Collapsible from "../../components/Collapsible";
import { useModal } from "../../hooks/useModal";
import { useSetting } from "../../hooks/useSetting";
import { Match, Phase, Squad } from "../../models";
import {
  DeleteButton,
  FieldGrid,
  SettingInput,
  SettingSelect,
  SettingSwitch,
} from "./SettingFields";
import { useOptions } from "./useOptions";

interface MatchesSettingProps {
  squad: Squad;
  phase: Phase;
  path: `phases.${number}.squads.${number}`;
}

const compare = (a: Match, b: Match) =>
  a.time == b.time ? a.matchOrder - b.matchOrder : a.time < b.time ? -1 : 1;

const MatchesSetting = ({ squad, phase, path }: MatchesSettingProps) => {
  const { tourney } = useSetting();
  const { t } = useTranslation();
  const { matchTypes } = useOptions();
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
  const getType = ({ matchType, matchOrder }: Match) => {
    const type = matchTypes.find((o) => o.value == matchType)?.label;
    return type && `${type} ${matchOrder || ""}`;
  };

  // the fields need the index of the match before the sort
  const matches = squad.matches
    .map((match, index) => ({ match, index }))
    .sort((a, b) => compare(a.match, b.match));
  const getDay = ({ match }: (typeof matches)[number]) =>
    dayjs(match.time).format("YYYY-MM-DD");

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">{t("setting.matches", "Matches")}</h3>
      {[...new Set(matches.map(getDay))].map((day) => (
        <section key={day} className="flex flex-col gap-2">
          <h4 className="font-semibold text-team-title first-letter:uppercase">
            {dayjs(day).format("dddd LL")}
          </h4>
          {matches
            .filter((m) => getDay(m) == day)
            .map(({ match, index }) => {
              const name = `${path}.matches.${index}` as const;
              return (
                <Collapsible
                  key={match.id}
                  title={
                    <>
                      <span className="block text-sm text-gray-600">
                        {[
                          dayjs(match.time).format("LT"),
                          match.location,
                          match.name,
                          getType(match),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      {getLabel(match.positionA)} - {getLabel(match.positionB)}
                    </>
                  }
                >
                  <FieldGrid>
                    <SettingInput
                      label={t("setting.time", "Date and time")}
                      name={`${name}.time`}
                      type="datetime-local"
                    />
                    <SettingInput
                      label={t("setting.location", "Location")}
                      name={`${name}.location`}
                    />
                    <SettingInput
                      label={t("setting.name", "Name")}
                      name={`${name}.name`}
                    />
                    <SettingSwitch
                      label={t("setting.shot", "Shootout if it is a draw")}
                      name={`${name}.shot`}
                    />
                    <SettingSelect
                      label={t("setting.type", "Type")}
                      name={`${name}.matchType`}
                      options={matchTypes}
                      isClearable
                    />
                    <SettingInput
                      label={t("setting.matchOrder", "Number")}
                      name={`${name}.matchOrder`}
                      type="number"
                      help={t(
                        "setting.matchOrderHelp",
                        "Its number in the bracket: 1 for the first semi-final",
                      )}
                    />
                  </FieldGrid>
                  <DeleteButton
                    label={t("button.delete", "Delete")}
                    testId="deleteMatch"
                    onPress={() =>
                      showConfirmDelete(true, { match, squad, phase })
                    }
                  />
                </Collapsible>
              );
            })}
        </section>
      ))}
    </div>
  );
};

export default MatchesSetting;
