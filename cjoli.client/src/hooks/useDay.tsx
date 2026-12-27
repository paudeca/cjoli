import { useContext } from "react";
import { DayContext } from "../contexts/CJoliContext";

export const useDay = () => {
  const ctx = useContext(DayContext);
  if (!ctx) {
    throw new Error("useDay has to be used within <CJoliProvider>");
  }
  return ctx;
};
