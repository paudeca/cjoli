import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { t } from "./i18n";
import MainButton from "./MainButton";
import { changePassword, HttpError } from "./player";
import TextField from "./TextField";

// for an account with a password: a player has a code
const PasswordForm = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string>();

  const close = () => {
    setIsOpen(false);
    setCurrent("");
    setPassword("");
    setConfirmation("");
    setError(undefined);
  };
  const save = async () => {
    setIsRunning(true);
    setError(undefined);
    try {
      await changePassword(current, password);
      close();
      setIsSaved(true);
    } catch (e) {
      setError(
        e instanceof HttpError && e.status == 400
          ? t("wrongPassword")
          : t("checkConnection"),
      );
    } finally {
      setIsRunning(false);
    }
  };

  if (!isOpen) {
    return (
      <>
        {isSaved && (
          <Text accessibilityLiveRegion="polite" style={styles.saved}>
            ✓ {t("passwordChanged")}
          </Text>
        )}
        <MainButton
          label={t("changePassword")}
          isOutline
          onPress={() => {
            setIsSaved(false);
            setIsOpen(true);
          }}
        />
      </>
    );
  }
  const isDifferent = !!confirmation && confirmation != password;
  return (
    <>
      <TextField
        label={t("currentPassword")}
        value={current}
        onChangeText={setCurrent}
        autoComplete="current-password"
        secureTextEntry
      />
      <TextField
        label={t("newPassword")}
        value={password}
        onChangeText={setPassword}
        autoComplete="new-password"
        secureTextEntry
      />
      <TextField
        label={t("confirmPassword")}
        value={confirmation}
        onChangeText={setConfirmation}
        autoComplete="new-password"
        secureTextEntry
      />
      {(isDifferent || !!error) && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {isDifferent ? t("passwordsDiffer") : error}
        </Text>
      )}
      <MainButton
        label={isRunning ? t("wait") : t("save")}
        isDisabled={
          isRunning || !current || !password || confirmation != password
        }
        onPress={save}
      />
      <MainButton label={t("cancel")} isOutline onPress={close} />
    </>
  );
};

const styles = StyleSheet.create({
  saved: { color: "#15803d", fontWeight: "600" },
  error: { color: "#b91c1c", fontWeight: "600" },
});

export default PasswordForm;
