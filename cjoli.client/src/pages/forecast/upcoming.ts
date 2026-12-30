import dayjs from "dayjs";
import { Match } from "../../models";

// a forecast is possible until the planned time of the match
export const isOpen = (match: Match) =>
  !match.done && dayjs(match.time).isAfter(dayjs());
