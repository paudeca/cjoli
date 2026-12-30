import { Button } from "@heroui/react";
import { useState } from "react";
import {
  BoxArrowRight,
  ChevronDoubleRight,
  HeptagonHalf,
  List,
} from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router-dom";
import TeamSelect from "../../components/TeamSelect";
import { useCJoli } from "../../hooks/useCJoli";
import useUid, { usePath } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import UpdateModal from "../../modals/UpdateModal";
import * as cjoliService from "../../services/cjoliService";
import BetScoreTotal from "./BetScoreTotal";
import BottomNav from "./BottomNav";
import MenuBrand from "./MenuBrand";
import MenuDrawer from "./MenuDrawer";
import { useMenu } from "./useMenu";

const TeamFilter = () => {
  const { loadTourneys, teams } = useCJoli();
  const { userConfig, saveFilteredTeam } = useUser();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const isRootPath = useLocation().pathname == "/";

  return (
    <div className="order-last flex w-full items-center gap-1 md:order-none md:w-64 lg:w-80">
      <div className="min-w-0 flex-1">
        <TeamSelect
          teams={teams || []}
          value={userConfig.filteredTeamId}
          onChangeTeam={async (team) => {
            const teamId = team ? team.id : 0;
            saveFilteredTeam(teamId);
            loadTourneys(await cjoliService.getTourneys(teamId));
            if (!isRootPath) {
              navigate(`/team/${teamId}`);
            }
          }}
          placeholder={t("home.selectTeam", "Select your team to filter")}
          isClearable={isRootPath}
        />
      </div>
      {!!userConfig.filteredTeamId && isRootPath && (
        <button
          type="button"
          aria-label={t("rank.team", "Team")}
          className="flex h-10 shrink-0 cursor-pointer items-center px-2"
          onClick={() => navigate(`/team/${userConfig.filteredTeamId}`)}
        >
          <HeptagonHalf size={20} />
          <ChevronDoubleRight size={20} />
        </button>
      )}
    </div>
  );
};

const linkClass =
  "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 whitespace-nowrap hover:bg-black/5 [&_svg]:size-5";

const HeaderNav = ({ openMenu }: { openMenu: () => void }) => {
  const uid = useUid();
  const items = useMenu().filter((item) => item.main);
  return (
    // on mobile a tourney has the bottom bar
    <nav
      className={`ms-auto shrink-0 items-center ${uid ? "hidden md:flex" : "flex"}`}
    >
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.to}
          aria-current={item.active ? "page" : undefined}
          className={`${linkClass} ${item.active ? "font-bold text-team-title" : ""}`}
        >
          {item.icon}
          {item.label}
          {item.id == "forecast" && <BetScoreTotal />}
        </Link>
      ))}
      <button type="button" className={linkClass} onClick={openMenu}>
        <List />
        <Trans i18nKey="menu.menu">Menu</Trans>
      </button>
    </nav>
  );
};

const MenuNav = () => {
  const { isCastPage } = useCJoli();
  const uid = useUid();
  const path = usePath();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);

  return (
    <>
      <header
        className={`sticky top-0 z-40 mb-3 flex items-center gap-2 border-b-3 border-team-secondary bg-white px-3 py-2 text-black ${uid ? "" : "flex-wrap"}`}
      >
        <MenuBrand />
        {!uid && <TeamFilter />}
        {isCastPage ? (
          <Button
            variant="outline"
            className="ms-auto"
            onPress={() => navigate(path)}
          >
            <Trans i18nKey="button.close">Close</Trans>
            <BoxArrowRight />
          </Button>
        ) : (
          <HeaderNav openMenu={() => setShow(true)} />
        )}
      </header>
      {!isCastPage && <BottomNav openMenu={() => setShow(true)} />}
      <MenuDrawer show={show} setShow={setShow} />
      <UpdateModal />
    </>
  );
};

export default MenuNav;
