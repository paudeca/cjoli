import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import { useNavigate } from "react-router-dom";
import useUid from "../../hooks/useUid";
import { useTranslation } from "react-i18next";

const MenuBrand = () => {
  const { tourney, teams, getTeamLogo } = useCJoli();
  const { userConfig } = useUser();
  const navigate = useNavigate();
  const uid = useUid();
  const { t } = useTranslation();

  const team = teams?.find((t) => t.id == userConfig.favoriteTeamId);
  const logo = getTeamLogo(team) ?? "/logo.svg";
  const tourneyLabel = uid && tourney?.name;

  return (
    <div className="flex min-w-0 items-center gap-3">
      <button
        type="button"
        aria-label={t("menu.home", "Home")}
        className="flex shrink-0 cursor-pointer gap-2"
        onClick={() => navigate("/")}
      >
        <img src={logo} alt="" className="size-10 object-contain md:size-12" />
        {team?.datas?.logo && uid != "cholet2026" && (
          <img
            src={team.datas.logo}
            alt=""
            className="size-10 object-contain md:size-12"
          />
        )}
      </button>
      <span className="truncate font-semibold">
        {tourneyLabel || (
          <>
            <span className="md:hidden">
              {t("shortTitle", "Ice Hockey")}
            </span>
            <span className="hidden md:inline">
              {t("title", "CJoli - Ice Hockey Tournament")}
            </span>
          </>
        )}
      </span>
    </div>
  );
};

export default MenuBrand;
