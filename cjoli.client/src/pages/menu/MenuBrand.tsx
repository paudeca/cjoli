import { useEffect, useState } from "react";
import { useServer } from "../../hooks/useServer";
import { useCJoli } from "../../hooks/useCJoli";
import { useUser } from "../../hooks/useUser";
import { useNavigate } from "react-router-dom";
import useUid from "../../hooks/useUid";
import { useTranslation } from "react-i18next";
import { Person } from "react-bootstrap-icons";

const MenuBrand = () => {
  const { tourney, teams, isCastPage, getTeamLogo } = useCJoli();
  const { userConfig } = useUser();
  const { register } = useServer();
  // local state: the count changes often and must only render this component
  const [countUser, setCountUser] = useState(0);
  const navigate = useNavigate();
  const uid = useUid();
  const { t } = useTranslation();

  useEffect(() => {
    register("users", ({ value }) => setCountUser(value!));
  }, [register]);

  const team = teams?.find((t) => t.id == userConfig.favoriteTeamId);
  const logo = getTeamLogo(team) ?? "/logo.png";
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
            <span className="md:hidden">Ice Hockey</span>
            <span className="hidden md:inline">
              {t("title", "CJoli - Ice Hockey Tournament")} - {__APP_VERSION__}
            </span>
          </>
        )}
      </span>
      {!isCastPage && (
        <span
          className="flex shrink-0 items-center gap-1 rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-700"
          data-testid="countUser"
        >
          {countUser}
          <Person aria-hidden />
        </span>
      )}
    </div>
  );
};

export default MenuBrand;
