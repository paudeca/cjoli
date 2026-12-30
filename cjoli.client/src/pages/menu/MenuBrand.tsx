import { useCJoli } from "../../hooks/useCJoli";
import { useMainTeams } from "../../hooks/useMainTeams";
import { useNavigate } from "react-router-dom";
import useUid from "../../hooks/useUid";
import { useTranslation } from "react-i18next";
import { findHostLogo } from "../select/tourneys";

const MenuBrand = () => {
  const { tourney } = useCJoli();
  const navigate = useNavigate();
  const uid = useUid();
  const { t } = useTranslation();

  const teams = useMainTeams(!!uid && !!tourney);
  // the list of the tourneys is not the page of a tourney
  const logo = uid && tourney ? findHostLogo(tourney, teams) : undefined;
  const tourneyLabel = uid && tourney?.name;

  return (
    <div className="flex min-w-0 items-center gap-3">
      <button
        type="button"
        aria-label={t("menu.home", "Home")}
        className="flex shrink-0 cursor-pointer items-center gap-2"
        onClick={() => navigate("/")}
      >
        <img
          src="/logo.svg"
          alt=""
          className={logo ? "size-7 md:size-9" : "size-10 md:size-12"}
        />
        {logo && (
          <img
            src={logo}
            alt=""
            className="size-10 object-contain md:size-12"
          />
        )}
      </button>
      <span className="truncate font-semibold">
        {tourneyLabel || (
          <>
            <span className="md:hidden">{t("shortTitle", "Ice Hockey")}</span>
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
