import { ReactNode } from "react";

const LeftCenterDiv = ({
  width,
  children,
}: {
  width?: number;
  children: ReactNode;
}) => (
  <div
    className="inline-flex max-w-full min-w-0 items-center text-left"
    style={{ minWidth: width }}
  >
    {children}
  </div>
);

export default LeftCenterDiv;
