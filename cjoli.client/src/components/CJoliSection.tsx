import { HTMLAttributes } from "react";
import { useCJoli } from "../hooks/useCJoli";

const CJoliSection = ({
  className = "",
  ...props
}: HTMLAttributes<HTMLElement>) => {
  const { isXl } = useCJoli();
  return (
    <section
      className={`mx-auto mb-4 w-full px-2 md:px-4 ${isXl ? "" : "max-w-6xl"} ${className}`}
      {...props}
    />
  );
};

export default CJoliSection;
