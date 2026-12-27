import React, { ReactNode } from "react";
import { Button } from "@heroui/react";

interface ButtonLoadingProps {
  variant?: "danger";
  children: ReactNode;
  onClick: () => Promise<void>;
  label?: string;
}

const ButtonLoading = ({
  variant,
  children,
  onClick,
  label,
}: ButtonLoadingProps) => {
  const [loading, setLoading] = React.useState(false);
  const handleClick = async () => {
    setLoading(true);
    try {
      await onClick();
    } finally {
      setLoading(false);
    }
  };
  return (
    <Button
      variant={variant}
      onPress={handleClick}
      isPending={loading}
      aria-label={label}
      className="mx-2"
    >
      {children}
    </Button>
  );
};

export default ButtonLoading;
