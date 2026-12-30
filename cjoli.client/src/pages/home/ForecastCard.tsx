import dayjs from "dayjs";
import { Bullseye, ChevronRight, Robot } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import CJoliSection from "../../components/CJoliSection";
import { useCJoli } from "../../hooks/useCJoli";
import { usePath } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import { isOpen } from "../forecast/upcoming";
import { useForecasts } from "../forecast/useForecasts";
import { hasForecasts } from "../rank/places";
import { formatRank, getPlayers } from "../rank/players";

// my points compared with the robot (0), absent before its first forecast
const RobotGap = ({ score }: { score: number }) => {
  const { ranking } = useCJoli();
  const { t } = useTranslation();
  const robot = ranking?.scores.bet.scores.find((s) => !s.userId);
  if (!robot) {
    return null;
  }
  const getText = () => {
    const gap = score - robot.score;
    if (gap == 0) return t("forecast.robotEven", "Level with the robot");
    return gap > 0
      ? t("forecast.robotAhead", {
          count: gap,
          defaultValue_one: "{{count}} point ahead of the robot",
          defaultValue_other: "{{count}} points ahead of the robot",
        })
      : t("forecast.robotBehind", {
          count: -gap,
          defaultValue_one: "{{count}} point behind the robot",
          defaultValue_other: "{{count}} points behind the robot",
        });
  };
  return (
    <span className="flex items-center gap-1 text-sm text-gray-600">
      <Robot />
      {getText()}
    </span>
  );
};

const Podium = () => {
  const { ranking, tourney, getTeam, getTeamLogo } = useCJoli();
  const { user } = useUser();
  const { t } = useTranslation();
  const players = getPlayers(ranking);
  const mine = players.find((p) => p.userId == user?.id);
  const getUser = (id: number) =>
    ranking?.scores.bet.users.find((u) => u.id == id);

  return (
    <div className="p-2">
      {mine && (
        <p className="rounded-lg bg-amber-100 p-2">
          <b>
            {`${t("forecast.myPlace", "My place")} : ${mine.rank} / ${players.length} · `}
            {t("forecast.points", {
              count: mine.score,
              defaultValue_one: "{{count}} point",
              defaultValue_other: "{{count}} points",
            })}
          </b>
          <RobotGap score={mine.score} />
        </p>
      )}
      <ol>
        {players.slice(0, 3).map((player) => {
          const teamId = getUser(player.userId)?.configs?.find(
            (c) => c.tourneyId == tourney?.id,
          )?.favoriteTeamId;
          const logo = getTeamLogo(teamId ? getTeam(teamId) : undefined);
          return (
            <li key={player.userId} className="flex h-9 items-center gap-2">
              <span className="w-8 text-center">{formatRank(player.rank)}</span>
              <span
                className={`min-w-0 flex-1 truncate ${player == mine ? "font-bold" : ""}`}
              >
                {getUser(player.userId)?.login}
              </span>
              {logo && (
                <img src={logo} alt="" className="size-7 object-contain" />
              )}
              <b className="w-10 text-right">{player.score}</b>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

// what is left to do, my place and the first players
const ForecastCard = () => {
  const { ranking, matches } = useCJoli();
  const { user } = useUser();
  const { t } = useTranslation();
  const path = usePath();
  const { forecasts, open, toFill, title } = useForecasts();
  const isPlaying = matches.some(isOpen);
  const hasPodium = hasForecasts(ranking);
  if (!isPlaying && !hasPodium) {
    return null;
  }

  const getText = () => {
    if (!isPlaying) return t("rank.ranking", "Ranking");
    if (!user && open.length > 0) {
      return t("forecast.join", "Guess the scores");
    }
    // unknown until my forecasts are loaded
    return forecasts || open.length == 0
      ? title
      : t("forecast.mine", "My forecasts");
  };
  const next = !user || forecasts ? toFill[0] : undefined;

  return (
    <CJoliSection data-testid="forecastCard">
      {/* the whole card opens the page */}
      <div className="relative overflow-hidden rounded-xl border-2 border-team-secondary bg-white text-black">
        <div className="flex items-center gap-3 bg-team-secondary p-3 text-team-secondary-foreground">
          <Bullseye size={28} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <Link
              to={`${path}forecast`}
              className="text-lg font-bold after:absolute after:inset-0"
            >
              {t("menu.forecasts", "Forecasts")}
            </Link>
            <p>{getText()}</p>
            {next && (
              <p className="text-sm">
                {t("forecast.next", {
                  time: dayjs(next.time).fromNow(),
                  defaultValue: "Next match: {{time}}",
                })}
              </p>
            )}
          </div>
          <ChevronRight size={20} className="shrink-0" />
        </div>
        {hasPodium && <Podium />}
      </div>
    </CJoliSection>
  );
};

export default ForecastCard;
