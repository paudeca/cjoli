import dayjs from "dayjs";
import type { Team, Tourney } from "../../cjoli.client/src/models";
import { t } from "./i18n.ts";

// U9 before U11
export const getCategories = (tourneys: Tourney[]) =>
  [...new Set(tourneys.map((t) => t.category).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "fr", { numeric: true }),
  );

// the category is shown next to the name
export const getShortName = ({ name, category }: Tourney) =>
  name
    .split(/\s+/)
    .filter((word) => word.toLowerCase() != category?.toLowerCase())
    .join(" ") || name;

// "Orléans-2026" gives " orleans 2026 ", to compare whole words
const toWords = (text: string) =>
  ` ${text} `
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ");

// the club chosen in the settings, or the one in the name or in the address, like on the web
export const findHost = (
  { name, uid, hostTeamId }: Tourney,
  teams: Team[] = [],
) => {
  const host = teams.find((team) => team.id == hostTeamId);
  if (host?.logo) {
    return host;
  }
  const words = toWords(`${uid.replace(/\d.*/, "")} ${name}`);
  return teams.find(
    (team) =>
      team.logo &&
      [team.name, team.fullName].some(
        (club) => club && words.includes(toWords(club)),
      ),
  );
};

export const findHostLogo = (tourney: Tourney, teams?: Team[]) =>
  findHost(tourney, teams)?.logo;

// "sam. 2 – dim. 3 janvier", one day only once
export const formatDates = (
  { startTime, endTime }: Tourney,
  isShort?: boolean,
) => {
  const [start, end] = [dayjs(startTime), dayjs(endTime)];
  const day = `${isShort ? "" : "ddd "}${t("dayFormat")}`;
  const month = t("monthFormat");
  const last = end.format(`${day} ${month}`);
  if (start.isSame(end, "day")) return last;
  return start.isSame(end, "month")
    ? `${start.format(day)}${isShort ? "–" : " – "}${last}`
    : `${start.format(`${day} ${month}`)} – ${last}`;
};

// the ones whose admins can still change, the next one first
export const getManagedTourneys = (
  tourneys: Tourney[],
  adminIds: number[],
  now = dayjs(),
) =>
  tourneys
    .filter((t) => !now.isAfter(t.endTime, "day") || adminIds.includes(t.id))
    .sort(
      (a, b) => dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf(),
    );

// same groups and order as SelectPage on the web
export const groupTourneys = (tourneys: Tourney[], now = dayjs()) => {
  const sorted = [...tourneys].sort(
    (a, b) => dayjs(b.startTime).valueOf() - dayjs(a.startTime).valueOf(),
  );
  const isPast = (t: Tourney) => now.isAfter(t.endTime);
  const isComing = (t: Tourney) => !isPast(t) && now.isBefore(t.startTime);
  const past = sorted.filter(isPast);
  // the last ones without a season
  const seasons = [...new Set(past.map((t) => t.season || ""))].sort((a, b) =>
    b.localeCompare(a),
  );
  return [
    {
      type: "live",
      // written on each card
      title: "",
      data: sorted.filter((t) => !isPast(t) && !isComing(t)),
    },
    {
      type: "coming",
      title: t("coming"),
      data: sorted.filter(isComing).reverse(),
    },
    ...seasons.map((season) => ({
      type: "past",
      title: season ? t("season", { season }) : t("otherTourneys"),
      data: past.filter((t) => (t.season || "") == season),
    })),
  ].filter((group) => group.data.length > 0);
};
