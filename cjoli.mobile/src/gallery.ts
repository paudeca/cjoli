import dayjs from "dayjs";
import type { Gallery, Message } from "../../cjoli.client/src/models";
import { getDayFormat, t } from "./i18n.ts";

export const getNextPage = ({ page, pageSize, total }: Gallery) =>
  (page + 1) * pageSize < total ? page + 1 : undefined;

// a photo published between two pages moves the last one to the next page
export const getPhotos = (pages: Gallery[]) => [
  ...new Map(pages.flatMap((p) => p.messages).map((m) => [m.id, m])).values(),
];

// a title for each day and rows of two photos
export const getDays = (photos: Message[]) => {
  const getDay = (photo: Message) => dayjs(photo.time).format("YYYY-MM-DD");
  return [...new Set(photos.map(getDay))].map((day) => {
    const title = dayjs(day).format(
      `dddd ${getDayFormat()} ${t("yearFormat")}`,
    );
    const ofDay = photos.filter((photo) => getDay(photo) == day);
    return {
      title: title[0].toUpperCase() + title.slice(1),
      data: ofDay.flatMap((_, i) => (i % 2 ? [] : [ofDay.slice(i, i + 2)])),
    };
  });
};
