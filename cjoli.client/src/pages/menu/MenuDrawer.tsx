import { Drawer, Dropdown } from "@heroui/react";
import dayjs from "dayjs";
import { ReactNode, useEffect, useState } from "react";
import {
  Android2,
  DoorOpen,
  FilePerson,
  GearWide,
  ListUl,
  PersonSquare,
} from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { useCJoli } from "../../hooks/useCJoli";
import { useModals } from "../../hooks/useModal";
import { isAndroid } from "../../hooks/useScreenSize";
import { useServer } from "../../hooks/useServer";
import useUid, { getUidDomain } from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
import * as cjoliService from "../../services/cjoliService";
import BetScoreTotal from "./BetScoreTotal";
import SimulationToggle from "./SimulationToggle";
import { useMenu } from "./useMenu";

const langs = [
  { key: "en", icon: "🇬🇧" },
  { key: "fr", icon: "🇫🇷" },
  { key: "pt", icon: "🇵🇹" },
  { key: "es", icon: "🇪🇸" },
  { key: "de", icon: "🇩🇪" },
  { key: "nl", icon: "🇳🇱" },
  { key: "fi", icon: "🇫🇮" },
  { key: "cs", icon: "🇨🇿" },
];

const itemClass =
  "flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-3 text-left text-black hover:bg-black/5 [&_svg]:size-5";

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-b border-separator py-2">
    <h3 className="px-3 text-sm font-semibold text-gray-600">{title}</h3>
    {children}
  </section>
);

const TourneyGroup = ({ close }: { close: () => void }) => {
  const { t } = useTranslation();
  // the others are in the bar
  const items = useMenu().filter((item) => !item.main);
  return (
    <Group title={t("menu.groupTourney", "The tourney")}>
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.to}
          onClick={close}
          aria-current={item.active ? "page" : undefined}
          className={`${itemClass} ${item.active ? "font-bold text-team-title" : ""}`}
        >
          {item.icon}
          <span className="flex-1">{item.label}</span>
          {item.id == "forecast" && <BetScoreTotal />}
        </Link>
      ))}
      <SimulationToggle />
    </Group>
  );
};

const LangSelect = () => {
  const { t, i18n } = useTranslation();
  const [lang, setLang] = useState(i18n.resolvedLanguage);
  const changeLang = (key: string) => {
    i18n.changeLanguage(key);
    setLang(key);
    dayjs.locale(key);
  };
  const label = `${langs.find((l) => l.key == lang)?.icon ?? "🇬🇧"} ${t(`lang.${lang}`)}`;
  return (
    <Dropdown>
      <Dropdown.Trigger className={itemClass}>{label}</Dropdown.Trigger>
      <Dropdown.Popover className="text-black">
        <Dropdown.Menu aria-label={label}>
          {langs
            .filter((l) => l.key != lang)
            .map((l) => (
              <Dropdown.Item
                key={l.key}
                id={l.key}
                textValue={l.key}
                onAction={() => changeLang(l.key)}
              >
                {`${l.icon} ${t(`lang.${l.key}`)}`}
              </Dropdown.Item>
            ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
};

const CJoliGroup = ({ close }: { close: () => void }) => {
  const { pathname } = useLocation();
  return (
    <Group title="CJoli">
      {/* the domain of a tourney does not have the other ones */}
      {pathname != "/" && !getUidDomain() && (
        <Link to="/" onClick={close} className={itemClass}>
          <ListUl />
          <Trans i18nKey="menu.allTourneys">All the tourneys</Trans>
        </Link>
      )}
      {isAndroid() && (
        <Link to="/app" onClick={close} className={itemClass}>
          <Android2 />
          <Trans i18nKey="menu.app">App</Trans>
        </Link>
      )}
      <LangSelect />
    </Group>
  );
};

const AccountGroup = ({ close }: { close: () => void }) => {
  const { loadRanking } = useCJoli();
  const { user, loadUser, isRootAdmin } = useUser();
  const uid = useUid();
  const { setShow } = useModals();
  const { t } = useTranslation();

  const showModal = (id: string) => {
    close();
    setShow(id, true);
  };

  const logout = async () => {
    await cjoliService.logout();
    loadUser(undefined);
    close();
    if (uid) {
      loadRanking(await cjoliService.getRanking(uid));
    }
  };

  return (
    <Group title={user?.login ?? t("menu.account", "My account")}>
      {user ? (
        <>
          {/* the code of a player is on the page of the forecasts */}
          {user.role != "PLAYER" && (
            <button
              type="button"
              className={itemClass}
              onClick={() => showModal("update")}
            >
              <PersonSquare />
              <Trans i18nKey="menu.update">Update</Trans>
            </button>
          )}
          {isRootAdmin && (
            <Link to="/admin" onClick={close} className={itemClass}>
              <GearWide />
              <Trans i18nKey="menu.admin">Administration</Trans>
            </Link>
          )}
          <button type="button" className={itemClass} onClick={logout}>
            <DoorOpen />
            <Trans i18nKey="menu.logout">Logout</Trans>
          </button>
        </>
      ) : (
        <button
          type="button"
          className={itemClass}
          onClick={() => showModal("login")}
        >
          <FilePerson />
          <Trans i18nKey="menu.login">Login</Trans>
        </button>
      )}
    </Group>
  );
};

interface MenuDrawerProps {
  show: boolean;
  setShow: (show: boolean) => void;
}

const MenuDrawer = ({ show, setShow }: MenuDrawerProps) => {
  const uid = useUid();
  const { register } = useServer();
  const { t } = useTranslation();
  // here and not in the drawer: the count also arrives while it is closed
  const [countUser, setCountUser] = useState(0);
  const close = () => setShow(false);

  useEffect(() => {
    register("users", ({ value }) => setCountUser(value!));
  }, [register]);

  return (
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
              {uid && <TourneyGroup close={close} />}
              <CJoliGroup close={close} />
              <AccountGroup close={close} />
              <p className="flex justify-between px-3 py-3 text-sm text-gray-600">
                <span data-testid="countUser">
                  {countUser > 0 &&
                    t("menu.online", {
                      count: countUser,
                      defaultValue: "{{count}} online",
                    })}
                </span>
                <span>{__APP_VERSION__}</span>
              </p>
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
};

export default MenuDrawer;
