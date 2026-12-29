import { Dropdown } from "@heroui/react";
import {
  Android2,
  DoorOpen,
  FilePerson,
  PencilSquare,
  PersonSquare,
} from "react-bootstrap-icons";
import { Trans, useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { ReactNode, useState } from "react";
import dayjs from "dayjs";
import * as cjoliService from "../../services/cjoliService";
import { useCJoli } from "../../hooks/useCJoli";
import { useModals } from "../../hooks/useModal";
import { isAndroid } from "../../hooks/useScreenSize";
import useUid from "../../hooks/useUid";
import { useUser } from "../../hooks/useUser";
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

const linkClass =
  "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-3 whitespace-nowrap hover:bg-black/5 lg:px-2 lg:py-2 [&_svg]:size-5";

const MenuDropdown = ({
  label,
  trigger,
  items,
}: {
  label: string;
  trigger: ReactNode;
  items: { id: string; content: ReactNode; onAction: () => void }[];
}) => (
  <Dropdown>
    <Dropdown.Trigger aria-label={label} className={linkClass}>
      {trigger}
    </Dropdown.Trigger>
    <Dropdown.Popover className="text-black">
      <Dropdown.Menu aria-label={label}>
        {items.map((item) => (
          <Dropdown.Item
            key={item.id}
            id={item.id}
            textValue={item.id}
            onAction={item.onAction}
          >
            {item.content}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown.Popover>
  </Dropdown>
);

// Used both in the header (large screens) and in the drawer
const MenuLinks = ({ onNavigate }: { onNavigate?: () => void }) => {
  const { loadRanking } = useCJoli();
  const { user, loadUser, isRootAdmin } = useUser();
  const uid = useUid();
  const { setShow } = useModals();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [lang, setLang] = useState(i18n.resolvedLanguage);
  // larger screens open the chat with the floating button
  const items = useMenu().filter((item) => item.id != "chat");

  const showModal = (id: string) => {
    onNavigate?.();
    setShow(id, true);
  };

  const logout = async () => {
    await cjoliService.logout();
    loadUser(undefined);
    onNavigate?.();
    if (uid) {
      loadRanking(await cjoliService.getRanking(uid));
    }
  };

  const changeLang = (key: string) => {
    i18n.changeLanguage(key);
    setLang(key);
    dayjs.locale(key);
  };

  return (
    <>
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.to}
          onClick={onNavigate}
          aria-current={item.active ? "page" : undefined}
          className={`${linkClass} ${item.active ? "font-bold text-team-title" : ""}`}
        >
          {item.icon}
          {item.label}
        </Link>
      ))}
      {uid && <SimulationToggle />}
      {isAndroid() && (
        // the header of the large screens has no room left
        <Link
          to="/app"
          onClick={onNavigate}
          className={`${linkClass} lg:hidden`}
        >
          <Android2 />
          <Trans i18nKey="menu.app">App</Trans>
        </Link>
      )}
      {!user && (
        <>
          <button
            type="button"
            className={linkClass}
            onClick={() => showModal("login")}
          >
            <FilePerson />
            <Trans i18nKey="menu.login">Login</Trans>
          </button>
          <button
            type="button"
            className={linkClass}
            onClick={() => showModal("register")}
          >
            <PencilSquare />
            <Trans i18nKey="menu.register">Register</Trans>
          </button>
        </>
      )}
      <MenuDropdown
        label={t(`lang.${lang}`)}
        trigger={langs.find((l) => l.key == lang)?.icon || "🇬🇧"}
        items={langs
          .filter((l) => l.key != lang)
          .map((l) => ({
            id: l.key,
            content: `${l.icon} ${t(`lang.${l.key}`)}`,
            onAction: () => changeLang(l.key),
          }))}
      />
      {user && (
        <MenuDropdown
          label={user.login}
          trigger={
            <>
              <PersonSquare />
              {user.login}
            </>
          }
          items={[
            {
              id: "update",
              content: <Trans i18nKey="menu.update">Update</Trans>,
              onAction: () => showModal("update"),
            },
            ...(isRootAdmin
              ? [
                  {
                    id: "admin",
                    content: <Trans i18nKey="menu.admin">Administration</Trans>,
                    onAction: () => {
                      onNavigate?.();
                      navigate("/admin");
                    },
                  },
                ]
              : []),
            {
              id: "logout",
              content: (
                <span className="flex items-center gap-2">
                  <DoorOpen />
                  <Trans i18nKey="menu.logout">Logout</Trans>
                </span>
              ),
              onAction: logout,
            },
          ]}
        />
      )}
    </>
  );
};

export default MenuLinks;
