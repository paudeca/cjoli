import { useTranslation } from "react-i18next";

// "1st", "2nd"...
export const usePlace = () => {
  const { t } = useTranslation();
  return (place: number) =>
    [t("rank.first", "1st"), t("rank.second", "2nd"), t("rank.third", "3rd")][
      place - 1
    ] ?? t("rank.rankth", { rank: place });
};
