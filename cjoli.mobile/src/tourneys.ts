import dayjs from "dayjs";
import type { Tourney } from "../../cjoli.client/src/models";

// U9 before U11
export const getCategories = (tourneys: Tourney[]) =>
  [...new Set(tourneys.map((t) => t.category).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "fr", { numeric: true }),
  );

// same groups and order as SelectPage on the web
export const groupTourneys = (tourneys: Tourney[], now = dayjs()) => {
  const sorted = [...tourneys].sort(
    (a, b) => dayjs(b.startTime).valueOf() - dayjs(a.startTime).valueOf(),
  );
  const isPast = (t: Tourney) => now.isAfter(t.endTime);
  const isComing = (t: Tourney) => !isPast(t) && now.isBefore(t.startTime);
  return [
    {
      type: "live",
      title: "En direct",
      data: sorted.filter((t) => !isPast(t) && !isComing(t)),
    },
    {
      type: "coming",
      title: "À venir",
      data: sorted.filter(isComing).reverse(),
    },
    { type: "past", title: "Passés", data: sorted.filter(isPast) },
  ].filter((group) => group.data.length > 0);
};
