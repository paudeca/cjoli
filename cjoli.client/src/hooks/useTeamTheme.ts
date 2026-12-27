import { useLayoutEffect } from "react";
import { useColor } from "./useColor";

const contrast = (white: boolean) => (white ? "black" : "white");

export const useTeamTheme = (primary: string, secondary: string) => {
  const { lightness, isWhite } = useColor();
  const accent = isWhite(primary) ? secondary : lightness(primary, 10);
  const vars: Record<string, string> = {
    "--cj-primary": primary,
    "--cj-secondary": secondary,
    "--cj-secondary-foreground": contrast(isWhite(secondary)),
    "--cj-title": !isWhite(secondary)
      ? secondary
      : !isWhite(primary)
        ? primary
        : "black",
    "--accent": accent,
    "--accent-foreground": contrast(isWhite(accent)),
  };

  useLayoutEffect(() => {
    Object.entries(vars).forEach(([name, value]) =>
      document.documentElement.style.setProperty(name, value),
    );
    // vars only depends on the two colors
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primary, secondary]);
};
