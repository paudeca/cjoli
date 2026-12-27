/* eslint-disable complexity */
import { Button, Chip } from "@heroui/react";
import Select from "react-select";
import CJoliCard from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import CJoliTabs from "../../components/CJoliTabs";
import { useNavigate, useParams } from "react-router-dom";
import { useCJoli } from "../../hooks/useCJoli";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { Team } from "../../models";
import { ArrowLeft } from "react-bootstrap-icons";
import TeamModal from "../../modals/TeamModal";
import { useUser } from "../../hooks/useUser";
import TeamPlayers from "./team/TeamPlayers";
import TeamRadar from "./team/TeamRadar";
import TeamTable from "./team/TeamTable";
import TeamTime from "./team/TeamTime";
import { useModal } from "../../hooks/useModal";
import { Trans, useTranslation } from "react-i18next";
import TeamSelect from "../../components/TeamSelect";
import { ModeScoreType } from "../../contexts/CJoliContext";
import useUid from "../../hooks/useUid";

const toOptions = (values: string[] = []) =>
  values.map((s) => ({ label: s, value: s }));

const TeamHeader = ({ team }: { team: Team }) => {
  const { getTeamRank, getTeamLogo, getTeamName, tourney, classNamesCast } =
    useCJoli();
  const uid = useUid();
  return (
    <div className="flex items-center gap-4 border-b border-separator p-4">
      <img
        src={getTeamLogo(team)}
        alt=""
        className="size-20 shrink-0 object-contain md:size-24"
      />
      <div className={`min-w-0 ${classNamesCast.table ?? ""}`}>
        <h2
          className={`font-semibold text-team-title ${classNamesCast.table ?? "text-xl"}`}
        >
          {getTeamName(team)}
        </h2>
        {uid && (
          <div className="text-gray-600">
            <Trans i18nKey="team.position">Position</Trans>:{" "}
            {getTeamRank(team)?.order}
          </div>
        )}
        {tourney?.config.hasYoungest && (
          <div className="text-gray-600">
            <Trans i18nKey="team.youngest">Youngest</Trans>:{" "}
            {team.youngest ? dayjs(team.youngest).format("L") : "-"}
          </div>
        )}
      </div>
    </div>
  );
};

// other team to compare with, and period of the scores
const TeamFilters = ({
  team,
  onChangeTeam,
}: {
  team: Team;
  onChangeTeam: (team?: Team) => void;
}) => {
  const { ranking, teams, tourney, modeScore, selectModeScore, getTeamName } =
    useCJoli();
  const uid = useUid();
  const { t } = useTranslation();
  const [seasons, setSeasons] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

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
        <select
          className="cj-select md:col-start-2"
          aria-label={t("team.season", "Season")}
          defaultValue={modeScore as string}
          onChange={(e) => selectModeScore(e.target.value as ModeScoreType)}
        >
          <option value="tourney">{tourney?.name}</option>
          <option value="season">
            {t("team.currentSeason", "Current season")}
          </option>
          <option value="allTime">{t("team.allSeasons", "All seasons")}</option>
        </select>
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

interface TeamStackProps {
  teamId?: number;
  teamIdB?: number;
  modeCast?: boolean;
}

const TeamStack = ({ teamId, teamIdB, modeCast }: TeamStackProps) => {
  const { getTeam, classNamesCast } = useCJoli();
  const uid = useUid();
  const { teamId: teamIdParam } = useParams();
  const { t } = useTranslation();
  const [teamB, setTeamB] = useState<Team | undefined>(
    teamIdB ? getTeam(teamIdB) : undefined,
  );
  const { setShow: showTeam } = useModal("team");
  const { isRootAdmin } = useUser();
  const navigate = useNavigate();
  const [active, setActive] = useState("general");

  useEffect(() => {
    if (teamIdB) {
      setTeamB(getTeam(teamIdB));
    }
  }, [teamIdB, setTeamB, getTeam]);

  const team = getTeam(teamId ?? parseInt(teamIdParam!));
  if (!team) {
    return null;
  }

  return (
    <CJoliSection data-testid="team">
      {!modeCast && uid && (
        <CJoliTabs
          tabs={[
            { id: "general", label: t("team.chart.general", "General") },
            { id: "players", label: t("team.chart.players", "Players") },
            { id: "timeline", label: t("team.chart.timeline", "Timeline") },
          ]}
          active={active}
          onSelect={setActive}
        />
      )}
      <CJoliCard>
        <TeamHeader team={team} />
        <div className={`p-3 md:p-4 ${classNamesCast.table ?? ""}`}>
          {active == "general" && (
            <>
              {!modeCast && <TeamFilters team={team} onChangeTeam={setTeamB} />}
              <div className="mt-4 flex flex-col items-center gap-4 lg:flex-row lg:items-start">
                <TeamRadar team={team} teamB={teamB} />
                <TeamTable team={team} teamB={teamB} />
              </div>
            </>
          )}
          {active == "timeline" && <TeamTime />}
          {active == "players" && <TeamPlayers team={team} />}
          {!modeCast && uid && (
            <div className="mt-4 flex justify-between">
              <Button variant="outline" onPress={() => navigate(-1)}>
                <ArrowLeft /> <Trans i18nKey="button.back">Back</Trans>
              </Button>
              {isRootAdmin && (
                <Button onPress={() => showTeam(true)}>
                  <Trans i18nKey="button.edit">Edit</Trans>
                </Button>
              )}
            </div>
          )}
        </div>
      </CJoliCard>
      <TeamModal team={team} />
    </CJoliSection>
  );
};

export default TeamStack;
