import { Button } from "@heroui/react";
import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import CJoliTabs from "../../components/CJoliTabs";
import TeamName from "../../components/TeamName";
import { useCJoli } from "../../hooks/useCJoli";
import { getPlayerStats } from "../match/matchSheet";
import { useRoster } from "../match/useRoster";
import PlayerDetails from "../team/PlayerDetails";
import { getScorers, PlayerStat } from "../team/players";
import { useTeamSheets } from "../team/useTeamEvents";

const SHORT_COUNT = 5;

// the best players of the tourney, once a match sheet names one
const Scorers = () => {
  const { t } = useTranslation();
  const { tourney } = useCJoli();
  const getRoster = useRoster();
  const getSheets = useTeamSheets();
  const [sort, setSort] = useState<PlayerStat>("goals");
  const [showAll, setShowAll] = useState(false);

  const teams = (tourney?.teams ?? []).map((team) => ({
    team,
    players: getPlayerStats(
      getRoster(team),
      getSheets(team).flatMap(({ events }) => events),
    ),
  }));
  if (getScorers(teams, "points").length == 0) return null;
  const players = getScorers(teams, sort);

  return (
    <CJoliSection data-testid="scorers">
      <CJoliCard className="flex flex-col gap-2 p-3 md:p-4">
        <CJoliTitle>
          <Trans i18nKey="team.players.scorers">Top scorers</Trans>
        </CJoliTitle>
        <CJoliTabs
          tabs={[
            { id: "goals", label: t("team.players.goals", "Goals") },
            { id: "assists", label: t("team.players.assists", "Assists") },
            { id: "points", label: t("team.players.points", "Points") },
          ]}
          active={sort}
          onSelect={(id) => setSort(id as PlayerStat)}
        />
        {players.length == 0 &&
          t(
            "team.players.noEvent",
            "Nothing in the match sheets of this tourney.",
          )}
        <ul>
          {players.slice(0, showAll ? undefined : SHORT_COUNT).map((player) => {
            const number = t("team.players.number", { number: player.number });
            return (
              <li
                key={`${player.team.id}-${player.number}`}
                data-testid="scorer"
                className="flex items-center gap-3 border-b border-separator py-1"
              >
                <b className="w-7 text-center">{player.rank}</b>
                <div className="flex min-w-0 flex-1 flex-col items-start md:flex-row md:items-center md:gap-4">
                  <span className="md:w-56">
                    <PlayerDetails
                      team={player.team}
                      player={player}
                      label={player.name || number}
                    />
                  </span>
                  <span className="text-sm text-gray-600">
                    <TeamName team={player.team} hideFavorite />
                  </span>
                </div>
                <b className="text-lg">{player[sort]}</b>
              </li>
            );
          })}
        </ul>
        {players.length > SHORT_COUNT && (
          <Button
            variant="ghost"
            className="self-center"
            aria-expanded={showAll}
            onPress={() => setShowAll(!showAll)}
          >
            {showAll
              ? t("team.players.showLess", "Show less")
              : t("team.players.showAll", "Show all")}
          </Button>
        )}
      </CJoliCard>
    </CJoliSection>
  );
};

export default Scorers;
