import type { Gallery } from "../../cjoli.client/src/models";

export const getNextPage = ({ page, pageSize, total }: Gallery) =>
  (page + 1) * pageSize < total ? page + 1 : undefined;

// a photo published between two pages moves the last one to the next page
export const getPhotos = (pages: Gallery[]) => [
  ...new Map(pages.flatMap((p) => p.messages).map((m) => [m.id, m])).values(),
];
