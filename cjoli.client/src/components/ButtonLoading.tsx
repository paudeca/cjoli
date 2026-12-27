import React, { ReactNode } from "react";
import { Button } from "@heroui/react";

interface ButtonLoadingProps {
  variant?: "danger";
  children: ReactNode;
  onClick: () => Promise<void>;
  label?: string;
  isDisabled?: boolean;
}

const ButtonLoading = ({
  variant,
  children,
  onClick,
  label,
  isDisabled,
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
      isDisabled={isDisabled}
      aria-label={label}
      className="mx-2"
    >
      {children}
    </Button>
  );
};

export default ButtonLoading;
