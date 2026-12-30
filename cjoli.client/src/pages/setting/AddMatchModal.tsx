import CJoliModal, { Field } from "../../components/CJoliModal";
import { Match, Phase, Squad } from "../../models";
import { useSetting } from "../../hooks/useSetting";
import { useModal } from "../../hooks/useModal";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

interface AddMatchModalProps {
  onAddMatch: (
    match: Match,
    { phase, squad }: { phase: Phase; squad: Squad },
  ) => Promise<boolean>;
}

const AddMatchModal = ({ onAddMatch }: AddMatchModalProps) => {
  const { tourney, getLabel } = useSetting();
  const { t } = useTranslation();
  const { data } = useModal<{ phase: Phase; squad: Squad }>("addMatch");

  const onSubmit = async (match: Match) => !!data && onAddMatch(match, data);

  const locationOptions = data?.squad.matches
    .reduce<string[]>((acc, m) => {
      if (m.location && !acc.includes(m.location)) return [...acc, m.location];
      return acc;
    }, [])
    .map((location) => ({ label: location, value: location }));
  locationOptions?.sort((a, b) => a.label.localeCompare(b.label));

  const nextTime = data?.squad.matches[data?.squad.matches.length - 1]?.time;

  const fields: Field<Match>[] = [
    {
      id: "positionA",
      label: `${t("setting.team", "Team")} 1`,
      type: "select",
      required: true,
      options: data?.squad.positions.map((p) => ({
        label: getLabel(p, tourney),
        value: p.value,
      })),
      autoFocus: true,
    },
    {
      id: "positionB",
      label: `${t("setting.team", "Team")} 2`,
      type: "select",
      required: true,
      options: data?.squad.positions.map((p) => ({
        label: getLabel(p, tourney),
        value: p.value,
      })),
    },
    {
      id: "time",
      label: t("setting.time", "Date and time"),
      type: "datetime-local",
    },
    {
      id: "location",
      label: t("setting.location", "Location"),
      type: "select",
      creatable: true,
      options: locationOptions,
    },
    { id: "name", label: t("setting.name", "Name"), type: "text" },
    {
      id: "shot",
      label: t("setting.shot", "Shootout if it is a draw"),
      type: "switch",
    },
  ];

  return (
    <CJoliModal
      id="addMatch"
      title={`${t("setting.addMatch", "Add a match")} · ${data?.squad?.name}`}
      fields={fields}
      onSubmit={onSubmit}
      values={{
        time: dayjs(nextTime).format("YYYY-MM-DDTHH:mm:ss"),
      }}
    />
  );
};

export default AddMatchModal;
