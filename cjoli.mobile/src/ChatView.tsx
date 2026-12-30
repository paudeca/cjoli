import { useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Ranking } from "../../cjoli.client/src/models";
import { getFailedMessage } from "./chat";
import MainButton from "./MainButton";
import { createGetTeamById } from "./ranking";
import { useTheme } from "./ThemeContext";
import { useChat } from "./useChat";
import { useKeyboardSpace } from "./useKeyboardSpace";

const QUESTIONS = [
  "Qui est premier ?",
  "Quel est le prochain match ?",
  "Quels sont les derniers résultats ?",
];

const ChatView = ({
  ranking,
  myTeamId,
}: {
  ranking: Ranking;
  myTeamId?: number;
}) => {
  const { card, secondary, onSecondary } = useTheme();
  const insets = useSafeAreaInsets();
  const { ref, space } = useKeyboardSpace();
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const [text, setText] = useState("");
  const { state, messages, suggestions, isOpen, isWaiting, ask } = useChat(
    ranking.tourney.uid,
    myTeamId,
  );
  const failedMessage = getFailedMessage(state);
  const myTeam = createGetTeamById(ranking)(myTeamId);
  const firstQuestions = [
    ...(myTeam ? [`Quand joue ${myTeam.name} ?`] : []),
    ...QUESTIONS,
  ];
  const nextQuestions = messages.length > 0 ? suggestions : firstQuestions;
  const questions = failedMessage ? [failedMessage] : nextQuestions;
  const question = text.trim();
  const canAsk = isOpen && !isWaiting;

  const send = () => {
    if (!canAsk || !question) return;
    ask(question);
    setText("");
  };

  return (
    <View
      ref={ref}
      // measured on Android
      collapsable={false}
      style={[styles.page, { paddingBottom: (space || insets.bottom) + 16 }]}
    >
      <View style={[styles.card, card]}>
        <ScrollView
          ref={list}
          style={styles.list}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => list.current?.scrollToEnd()}
          onLayout={() => list.current?.scrollToEnd()}
        >
          {canAsk && messages.length == 0 && (
            <Text style={styles.info}>
              Bonjour ! Posez vos questions sur les matchs, les résultats ou les
              classements du tournoi.
            </Text>
          )}
          {messages.map(({ type, message }, i) => {
            const isUser = type == "user";
            return (
              <View
                key={i}
                accessibilityLiveRegion={isUser ? "none" : "polite"}
                style={[
                  styles.bubble,
                  isUser && [styles.mine, { backgroundColor: secondary }],
                ]}
              >
                <Text
                  selectable
                  style={[styles.text, isUser && { color: onSecondary }]}
                >
                  {message}
                </Text>
              </View>
            );
          })}
          {isWaiting && (
            <View style={styles.waiting}>
              <ActivityIndicator />
              <Text style={styles.info}>L'assistant écrit…</Text>
            </View>
          )}
          {failedMessage && (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              L'assistant n'a pas répondu : réessayez
            </Text>
          )}
          {!isOpen && <Text style={styles.info}>Connexion…</Text>}
          {canAsk &&
            questions.map((q) => (
              <Pressable
                key={q}
                accessibilityRole="button"
                style={styles.question}
                onPress={() => ask(q)}
              >
                <Text style={styles.questionText}>{q}</Text>
              </Pressable>
            ))}
        </ScrollView>
        <View style={styles.form}>
          <TextInput
            accessibilityLabel="Votre question"
            placeholder="Votre question"
            placeholderTextColor="#6b7280"
            style={styles.input}
            value={text}
            onChangeText={setText}
            maxLength={500}
            returnKeyType="send"
            submitBehavior="submit"
            onSubmitEditing={send}
          />
          <MainButton
            label="Envoyer"
            isDisabled={!canAsk || !question}
            onPress={send}
          />
        </View>
        <Text style={styles.notice}>
          Les réponses sont automatiques et peuvent contenir des erreurs
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, padding: 16 },
  card: {
    backgroundColor: "white",
    borderRadius: 12,
    flex: 1,
    overflow: "hidden",
  },
  list: { flex: 1 },
  content: { gap: 12, padding: 12 },
  bubble: {
    alignSelf: "flex-start",
    backgroundColor: "#f3f4f6",
    borderRadius: 16,
    maxWidth: "88%",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  mine: { alignSelf: "flex-end" },
  text: { fontSize: 16, lineHeight: 22 },
  info: { color: "#4b5563", fontSize: 16 },
  waiting: { alignItems: "center", flexDirection: "row", gap: 8 },
  error: { color: "#b91c1c", fontWeight: "600" },
  question: {
    alignSelf: "flex-start",
    borderColor: "#9ca3af",
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  questionText: { fontSize: 16, fontWeight: "600" },
  form: {
    borderColor: "#d1d5db",
    borderTopWidth: 1,
    flexDirection: "row",
    gap: 8,
    padding: 12,
  },
  input: {
    borderColor: "#9ca3af",
    borderRadius: 8,
    borderWidth: 1,
    color: "black",
    flex: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  notice: {
    color: "#4b5563",
    fontSize: 12,
    paddingBottom: 8,
    paddingHorizontal: 12,
    textAlign: "center",
  },
});

export default ChatView;
