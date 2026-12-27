import { ReactNode } from "react";

interface CJoliTabsProps {
  tabs: { id: string; label: ReactNode }[];
  onSelect: (key: string) => void;
  active: string;
}

const CJoliTabs = ({ tabs, onSelect, active }: CJoliTabsProps) => (
  <div className="mb-3 flex gap-1 overflow-x-auto rounded-full bg-white p-1">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        type="button"
        aria-current={tab.id == active}
        className={`h-10 flex-1 cursor-pointer rounded-full px-4 font-semibold whitespace-nowrap ${tab.id == active ? "bg-team-secondary text-team-secondary-foreground" : "text-team-title hover:bg-black/5"}`}
        onClick={() => onSelect(tab.id)}
      >
        {tab.label}
      </button>
    ))}
  </div>
);

export default CJoliTabs;
