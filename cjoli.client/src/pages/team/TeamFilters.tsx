import { Chip } from "@heroui/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Select from "react-select";
import TeamSelect from "../../components/TeamSelect";
import { useCJoli } from "../../hooks/useCJoli";
import useUid from "../../hooks/useUid";
import { Team } from "../../models";
import ModeScoreSelect from "../home/team/ModeScoreSelect";

const toOptions = (values: string[] = []) =>
  values.map((s) => ({ label: s, value: s }));

// other team to compare with, and period of the scores
const TeamFilters = ({
  team,
  onChangeTeam,
}: {
  team: Team;
  onChangeTeam: (team?: Team) => void;
}) => {
  const { ranking, teams, selectModeScore, getTeamName } = useCJoli();
  const uid = useUid();
  const { t } = useTranslation();
  const [seasons, setSeasons] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  // the next team, or a tourney, starts without these filters
  useEffect(() => {
    if (!uid) return () => selectModeScore("tourney");
  }, [uid, selectModeScore]);

  return (
    <div className="grid items-center gap-3 md:grid-cols-2">
      <div className="flex items-center gap-3 text-lg font-semibold">
        {getTeamName(team)}
        <Chip>VS</Chip>
      </div>
      <TeamSelect
        teams={teams?.filter((t) => t.id != team.id) ?? []}
        onChangeTeam={onChangeTeam}
        placeholder={t("match.compare", "Compare")}
        isClearable
      />
      {uid ? (
        <ModeScoreSelect className="md:col-start-2" />
      ) : (
        <>
          <Select
            placeholder={t("team.season", "Season")}
            aria-label={t("team.season", "Season")}
            options={toOptions(ranking?.seasons)}
            isMulti
            onChange={(e) => {
              const s = e.map((a) => a.label);
              setSeasons(s);
              selectModeScore({ seasons: s, categories });
            }}
          />
          <Select
            placeholder={t("team.category", "Category")}
            aria-label={t("team.category", "Category")}
            options={toOptions(ranking?.categories)}
            isMulti
            onChange={(e) => {
              const c = e.map((a) => a.label);
              setCategories(c);
              selectModeScore({ categories: c, seasons });
            }}
          />
        </>
      )}
    </div>
  );
};

export default TeamFilters;
