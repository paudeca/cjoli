import { ReactNode, useRef, useState } from "react";
import { Dialog, Popover } from "react-aria-components";
import { Button } from "@heroui/react";
import { Trans } from "react-i18next";

interface CJoliPopoverProps {
  label: string;
  trigger: ReactNode;
  title?: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
  hideClose?: boolean;
}

// The popover is mounted only while open, so a closed one costs a single button
const CJoliPopover = ({
  label,
  trigger,
  title,
  children,
  className = "",
  hideClose,
}: CJoliPopoverProps) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={label}
        onClick={() => setOpen(!open)}
        className={`inline-flex shrink-0 cursor-pointer items-center justify-center ${className}`}
      >
        {trigger}
      </button>
      {open && (
        <Popover
          triggerRef={ref}
          isOpen
          onOpenChange={setOpen}
          className="popover max-w-[calc(100vw-1rem)] overflow-y-auto text-black"
        >
          <Dialog className="popover__dialog" aria-label={label}>
            {title && <div className="mb-3 font-semibold">{title}</div>}
            {typeof children == "function" ? children(close) : children}
            {!hideClose && (
              <Button size="sm" className="mt-3" onPress={close}>
                <Trans i18nKey="button.close">Close</Trans>
              </Button>
            )}
          </Dialog>
        </Popover>
      )}
    </>
  );
};

export default CJoliPopover;
