import { List } from "react-bootstrap-icons";
import { Trans } from "react-i18next";
import { Link } from "react-router-dom";
import { useMenu } from "./useMenu";

const itemClass =
  "flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 py-2 text-xs [&_svg]:size-5";

const BottomNav = ({ openMenu }: { openMenu: () => void }) => {
  const items = useMenu().filter((item) => item.main);
  if (items.length == 0) {
    return null;
  }
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t-2 border-team-secondary bg-white pb-[env(safe-area-inset-bottom)] text-black md:hidden">
      {items.map((item) => (
        <Link
          key={item.id}
          to={item.to}
          aria-current={item.active ? "page" : undefined}
          className={`${itemClass} ${item.active ? "font-bold text-team-title" : ""}`}
        >
          {item.icon}
          <span className="max-w-full truncate">{item.label}</span>
        </Link>
      ))}
      <button type="button" className={itemClass} onClick={openMenu}>
        <List />
        <Trans i18nKey="menu.menu">Menu</Trans>
      </button>
    </nav>
  );
};

export default BottomNav;
