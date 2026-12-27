import { Button, Drawer } from "@heroui/react";
import { useState } from "react";
import {
  BoxArrowRight,
  ChevronDoubleRight,
  HeptagonHalf,
  List,
} from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import IconButton from "../../components/IconButton";
import TeamSelect from "../../components/TeamSelect";
import { useCJoli } from "../../hooks/useCJoli";
import useUid, { usePath } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import RegisterModal from "../../modals/RegisterModal";
import UpdateModal from "../../modals/UpdateModal";
import * as cjoliService from "../../services/cjoliService";
import BetScoreTotal from "./BetScoreTotal";
import BottomNav from "./BottomNav";
import MenuBrand from "./MenuBrand";
import MenuLinks from "./MenuLinks";
import SimulationToggle from "./SimulationToggle";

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

const MenuNav = () => {
  const { tourney, isCastPage } = useCJoli();
  const uid = useUid();
  const path = usePath();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [show, setShow] = useState(false);

  return (
    <>
      <header
        className={`sticky top-0 z-40 mb-3 flex items-center gap-2 border-b-3 border-team-secondary bg-white px-3 py-2 text-black ${uid ? "" : "flex-wrap"}`}
      >
        <MenuBrand />
        {!uid && <TeamFilter />}
        {uid && tourney?.name && !isCastPage && (
          <div className="ms-auto flex items-center gap-2 lg:ms-2">
            <SimulationToggle />
            <BetScoreTotal />
          </div>
        )}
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
          <>
            <nav className="ms-auto hidden items-center lg:flex">
              <MenuLinks />
            </nav>
            {/* on mobile a tourney has the bottom bar */}
            <IconButton
              label={t("menu.menu", "Menu")}
              className={`lg:hidden ${uid ? "max-md:hidden" : "ms-auto"}`}
              onClick={() => setShow(true)}
            >
              <List size={24} />
            </IconButton>
          </>
        )}
      </header>
      {!isCastPage && <BottomNav openMenu={() => setShow(true)} />}
      <Drawer isOpen={show} onOpenChange={setShow}>
        <Drawer.Backdrop>
          <Drawer.Content placement="right">
            <Drawer.Dialog className="text-black">
              <Drawer.CloseTrigger />
              <Drawer.Header>
                <Drawer.Heading>
                  <Trans i18nKey="menu.menu">Menu</Trans>
                </Drawer.Heading>
              </Drawer.Header>
              <Drawer.Body className="flex flex-col">
                <MenuLinks onNavigate={() => setShow(false)} />
              </Drawer.Body>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer>
      <RegisterModal />
      <UpdateModal />
    </>
  );
};

export default MenuNav;
