import { ReactNode } from "react";
import CJoliPopover from "./CJoliPopover";

// native title on hover, popover on click so that it also works on touch screens
const CJoliTooltip = ({
  children,
  info,
}: {
  children: ReactNode;
  info: string;
}) => (
  <CJoliPopover label={info} trigger={children} hideClose>
    {info}
  </CJoliPopover>
);

export default CJoliTooltip;
