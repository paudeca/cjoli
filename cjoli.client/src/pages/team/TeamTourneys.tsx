import { useQueries, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Trans, useTranslation } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import { useCJoli } from "../../hooks/useCJoli";
import { usePlace } from "../../hooks/usePlace";
import { Team } from "../../models";
import * as cjoliService from "../../services/cjoliService";
import { TourneyLine } from "../select/TourneyLink";
import { getTeamSeasons } from "./seasons";

type Season = ReturnType<typeof getTeamSeasons>[number];

const MEDALS = ["🥇 ", "🥈 ", "🥉 "];

const Result = ({ isComing, isPast, result }: Season["tourneys"][number]) => {
  const { t } = useTranslation();
  const getPlaceName = usePlace();
  if (isComing) return t("select.coming", "Coming");
  return (
    <>
      <b className="block text-black">
        {!isPast && t("select.live", "Live")}
        {isPast &&
          !!result?.place &&
          `${MEDALS[result.place - 1] ?? ""}${t("team.place", {
            rank: getPlaceName(result.place),
            total: result.total,
            defaultValue: "{{rank}} of {{total}}",
          })}`}
      </b>
      {!!result?.game && (
        // no room for it next to the name on a phone
        <span className="hidden sm:inline">
          {[
            t("team.win", { count: result.win }),
            t("team.draw", { count: result.neutral }),
            t("team.loss", { count: result.loss }),
          ].join(", ")}
        </span>
      )}
    </>
  );
};

const SeasonBySeason = ({ seasons }: { seasons: Season[] }) => {
  const { t } = useTranslation();
  const known = seasons.filter((s) => s.winShare !== undefined).reverse();
  // nothing to compare
  if (known.length < 2) return null;
  return (
    <CJoliCard className="mt-3 p-3 md:p-4">
      <CJoliTitle>
        <Trans i18nKey="team.seasonBySeason">Season after season</Trans>
      </CJoliTitle>
      <p className="mb-2 text-sm text-gray-600">
        <Trans i18nKey="team.winShare">Share of matches won</Trans>
      </p>
      <ul data-testid="seasons">
        {known.map(({ season, game, winShare = 0 }) => (
          <li key={season} className="py-2">
            <span className="flex justify-between">
              {season}
              <span className="text-gray-600">
                {`${Math.round(winShare * 100)} % · `}
                {t("team.played", { count: game })}
              </span>
            </span>
            <span aria-hidden className="mt-1.5 block h-2 rounded bg-gray-200">
              <span
                className="block h-2 rounded bg-win"
                style={{ width: `${winShare * 100}%` }}
              />
            </span>
          </li>
        ))}
      </ul>
    </CJoliCard>
  );
};

// all the tourneys of a team, out of a tourney
const TeamTourneys = ({ team }: { team: Team }) => {
  const { modeScore } = useCJoli();
  const { data = [] } = useQuery({
    queryKey: ["getTeamTourneys", team.id],
    queryFn: () => cjoliService.getTourneys(team.id),
  });
  // the filters of the statistics
  const { seasons: years = [], categories = [] } =
    typeof modeScore == "object" ? modeScore : {};
  const tourneys = data.filter(
    ({ season, category }) =>
      (years.length == 0 || years.includes(season)) &&
      (categories.length == 0 || categories.includes(category)),
  );
  const results = useQueries({
    queries: tourneys.map(({ uid, startTime }) => ({
      queryKey: ["getTourneyResult", uid, team.id],
      queryFn: () => cjoliService.getTourneyResult(uid, team.id),
      enabled: dayjs().isAfter(startTime),
    })),
  });
  const seasons = getTeamSeasons(
    tourneys,
    results.map((r) => r.data),
  );
  if (seasons.length == 0) return null;
  return (
    <>
      <CJoliCard className="mt-3 p-3 md:p-4" data-testid="tourneys">
        <CJoliTitle>
          <Trans i18nKey="team.tourneys">Its tournaments</Trans>
        </CJoliTitle>
        {seasons.map((s) => (
          <div key={s.season}>
            <h3 className="mt-3 text-sm text-gray-600">{s.season}</h3>
            <div className="divide-y divide-separator">
              {s.tourneys.map((row) => (
                <TourneyLine key={row.tourney.uid} tourney={row.tourney}>
                  <Result {...row} />
                </TourneyLine>
              ))}
            </div>
          </div>
        ))}
      </CJoliCard>
      <SeasonBySeason seasons={seasons} />
    </>
  );
};

export default TeamTourneys;
