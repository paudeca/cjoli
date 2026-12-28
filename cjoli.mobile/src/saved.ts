export interface Saved<T> {
  updatedAt: number;
  data: T;
}

// the answer of the server is kept as it is, with its date
export const toSaved = (json: string, updatedAt = Date.now()) =>
  `{"updatedAt":${updatedAt},"data":${json}}`;

// undefined for a missing or damaged file, for example when the app was closed while saving
export const parseSaved = <T>(text?: string): Saved<T> | undefined => {
  try {
    const saved = JSON.parse(text ?? "");
    return saved?.updatedAt && saved.data ? saved : undefined;
  } catch {
    return undefined;
  }
};
