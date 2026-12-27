import { HTMLAttributes } from "react";

const CJoliCard = ({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={`overflow-hidden rounded-2xl border-2 border-team-secondary bg-white text-black ${className}`}
    {...props}
  />
);

export const CJoliTitle = ({
  className = "",
  ...props
}: HTMLAttributes<HTMLHeadingElement>) => (
  <h2
    className={`flex items-center gap-1 text-xl font-semibold text-team-title ${className}`}
    {...props}
  />
);

export default CJoliCard;
