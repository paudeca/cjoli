import { toast } from "@heroui/react";
import { useCallback } from "react";

export const useToast = () => {
  const showToast = useCallback(
    (type: "danger" | "success", message: string) => {
      toast[type](message);
    },
    [],
  );
  return { showToast };
};
