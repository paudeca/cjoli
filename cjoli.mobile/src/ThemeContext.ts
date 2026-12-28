import { createContext, useContext } from "react";
import { getTheme } from "./theme";

// the colors of my team in a tourney
export const ThemeContext = createContext(getTheme());

export const useTheme = () => useContext(ThemeContext);
