import { router, Stack } from "expo-router";
import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  type Language,
  language,
  LANGUAGE_NAMES,
  phoneLanguage,
  t,
} from "./i18n";
import { useLanguage } from "./useLanguage";

const LANGUAGES = Object.entries(LANGUAGE_NAMES) as [Language, string][];

const LanguageList = ({ onClose }: { onClose: () => void }) => {
  const { chosen, chooseLanguage } = useLanguage();
  const choices = [[undefined, t("phoneLanguage")] as const, ...LANGUAGES];
  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.screen}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("close")}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>
            {t("language")}
          </Text>
          <ScrollView accessibilityRole="radiogroup">
            {choices.map(([lang, name]) => {
              const isChosen = (lang ?? "") == chosen;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isChosen }}
                  style={styles.line}
                  onPress={() => {
                    onClose();
                    chooseLanguage(lang);
                  }}
                >
                  <View style={styles.name}>
                    <Text style={[styles.text, isChosen && styles.chosen]}>
                      {name}
                    </Text>
                    {!lang && (
                      <Text style={styles.help}>
                        {LANGUAGE_NAMES[phoneLanguage]}
                      </Text>
                    )}
                  </View>
                  {isChosen && <Text style={styles.chosen}>✓</Text>}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// in the header of the list of the tourneys: the account and the language
const HomeButtons = () => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.buttons}>
              <Pressable
                accessibilityRole="button"
                style={styles.button}
                onPress={() => router.push("/login")}
              >
                <Text style={styles.buttonText}>{t("myAccount")}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t("language")} : ${LANGUAGE_NAMES[language]}`}
                style={styles.button}
                onPress={() => setIsOpen(true)}
              >
                <Text style={styles.buttonText}>
                  {LANGUAGE_NAMES[language].split(" ")[0]}{" "}
                  {language.toUpperCase()}
                </Text>
              </Pressable>
            </View>
          ),
        }}
      />
      {isOpen && <LanguageList onClose={() => setIsOpen(false)} />}
    </>
  );
};

const styles = StyleSheet.create({
  buttons: { flexDirection: "row" },
  button: { justifyContent: "center", minHeight: 48, paddingHorizontal: 8 },
  buttonText: { color: "white", fontSize: 16, fontWeight: "600" },
  screen: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 12,
    maxHeight: "90%",
    padding: 16,
  },
  title: { fontSize: 18, fontWeight: "bold", paddingBottom: 8 },
  line: {
    alignItems: "center",
    borderColor: "#9ca3af",
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    minHeight: 48,
  },
  name: { flex: 1, paddingVertical: 4 },
  text: { fontSize: 16 },
  help: { color: "#4b5563" },
  chosen: { fontSize: 16, fontWeight: "bold" },
});

export default HomeButtons;
