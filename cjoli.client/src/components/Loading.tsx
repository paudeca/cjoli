import { ReactNode } from "react";

export const MyProgressBar = () => <div className="cj-progress" />;

const Loading = ({
  ready,
  children,
}: {
  ready: boolean;
  children: ReactNode;
}) => {
  return (
    <>
      {!ready && (
        <div className="p-6">
          <MyProgressBar />
        </div>
      )}
      {ready && children}
    </>
  );
};

export default Loading;
