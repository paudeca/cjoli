import { ReactNode } from "react";
import useScreenSize from "../hooks/useScreenSize";

const ButtonFixed = ({ children }: { children: ReactNode }) => {
  const { isMobile } = useScreenSize();
  return (
    <div
      className={`fixed z-30 flex flex-col gap-2 ${
        isMobile
          ? "start-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] mx-2"
          : "end-0 bottom-0 m-4 items-end"
      }`}
    >
      {children}
    </div>
  );
};

export default ButtonFixed;
