import { useState } from "react";
import { RefreshControl } from "react-native";

// pull to refresh; the spinner ignores the automatic updates
export const useRefresh = (refetch: () => Promise<unknown>) => {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      colors={["#952721"]}
    />
  );
};
