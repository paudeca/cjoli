import { useTranslation } from "react-i18next";
import { ModeScoreType } from "../../../contexts/CJoliContext";
import { useCJoli } from "../../../hooks/useCJoli";

const ModeScoreSelect = ({ className = "" }: { className?: string }) => {
  const { tourney, modeScore, selectModeScore } = useCJoli();
  const { t } = useTranslation();
  return (
    <select
      className={`cj-select ${className}`}
      aria-label={t("team.season", "Season")}
      defaultValue={modeScore as string}
      onChange={(e) => selectModeScore(e.target.value as ModeScoreType)}
    >
      <option value="tourney">{tourney?.name}</option>
      <option value="season">
        {t("team.currentSeason", "Current season")}
      </option>
      <option value="allTime">{t("team.allSeasons", "All seasons")}</option>
    </select>
  );
};

export default ModeScoreSelect;
