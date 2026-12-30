import { HTMLAttributes } from "react";

const CJoliSection = ({
  className = "",
  ...props
}: HTMLAttributes<HTMLElement>) => (
  <section
    className={`mx-auto mb-4 w-full max-w-6xl px-2 md:px-4 ${className}`}
    {...props}
  />
);

export default CJoliSection;
