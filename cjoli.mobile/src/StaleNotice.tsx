import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { t } from "./i18n";

interface StaleNoticeProps {
  isError: boolean;
  isFetching: boolean;
  dataUpdatedAt: number;
}

// shown above the last loaded data when an update fails, or is slow to replace old data
const StaleNotice = ({
  isError,
  isFetching,
  dataUpdatedAt,
}: StaleNoticeProps) => {
  const isOld = isFetching && Date.now() - dataUpdatedAt > 60000;
  const [isSlow, setSlow] = useState(false);
  useEffect(() => {
    if (!isOld) return;
    const timer = setTimeout(() => setSlow(true), 1000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [isOld]);

  if (!isError && !(isOld && isSlow)) return null;
  return (
    <Text accessibilityLiveRegion="polite" style={styles.notice}>
      {t(isError ? "updateFailed" : "updating", {
        date: dayjs(dataUpdatedAt).format(t("updateTimeFormat")),
      })}
    </Text>
  );
};

const styles = StyleSheet.create({
  notice: {
    backgroundColor: "#fef3c7",
    color: "#78350f",
    padding: 12,
    textAlign: "center",
  },
});

export default StaleNotice;
