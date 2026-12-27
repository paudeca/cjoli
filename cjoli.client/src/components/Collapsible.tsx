import { ReactNode, useState } from "react";
import { ChevronDown } from "react-bootstrap-icons";

interface CollapsibleProps {
  title: ReactNode;
  children: ReactNode;
}

// the content is only rendered when open: a tourney has hundreds of them
const Collapsible = ({ title, children }: CollapsibleProps) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-white">
      <button
        type="button"
        aria-expanded={open}
        className="flex min-h-11 w-full cursor-pointer items-center gap-2 px-3 py-2 text-left"
        onClick={() => setOpen(!open)}
      >
        <span className="min-w-0 flex-1 break-words">{title}</span>
        <ChevronDown
          className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-t border-separator p-3">
          {children}
        </div>
      )}
    </div>
  );
};

export default Collapsible;
