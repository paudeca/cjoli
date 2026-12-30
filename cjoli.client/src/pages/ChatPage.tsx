import { useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@heroui/react";
import { Person, Robot, Send } from "react-bootstrap-icons";
import { useForm } from "react-hook-form";
import useWebSocket, { ReadyState } from "react-use-websocket";
import dayjs from "dayjs";
import useUid from "../hooks/useUid";
import { useApi } from "../hooks/useApi";
import { useQuery } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
import { useUser } from "../hooks/useUser";
import { useCJoli } from "../hooks/useCJoli";
import CJoliCard from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";

interface Message {
  message: string;
  author: "bot" | "user";
  time: Date;
}

// without message: the server has no answer
interface Reply {
  message?: string;
  suggestions: string[];
}

const server = import.meta.env.VITE_API_WS;

const ChatMessage = ({ message: m }: { message: Message }) => {
  const isUser = m.author == "user";
  return (
    <div
      className={`flex max-w-[90%] gap-2 ${isUser ? "flex-row-reverse self-end" : "self-start"}`}
    >
      <div className="flex shrink-0 flex-col items-center text-xs text-gray-600">
        {isUser ? <Person size={20} /> : <Robot size={20} />}
        {dayjs(m.time).format("LT")}
      </div>
      <div
        className={`min-w-0 rounded-2xl px-3 py-2 break-words whitespace-pre-line ${isUser ? "bg-team-secondary text-team-secondary-foreground" : "bg-surface-secondary"}`}
      >
        {m.message}
      </div>
    </div>
  );
};

const useChat = (favoriteTeamId: number, isReady: boolean) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isWaiting, setIsWaiting] = useState(false);
  const uid = useUid();
  const { i18n } = useTranslation();
  const params = new URLSearchParams({
    lang: i18n.resolvedLanguage ?? "",
    favoriteTeamId: `${favoriteTeamId}`,
  });
  const { sendJsonMessage, readyState } = useWebSocket(
    `${server}/chat/${uid}/ws?${params}`,
    {
      shouldReconnect: () => true,
      reconnectAttempts: 100,
      reconnectInterval: (count: number) =>
        Math.min(Math.pow(2, count) * 1000, 60000),
      // an empty message asks for the welcome, not again after a cut
      onOpen: () => {
        if (messages.length == 0) {
          setIsWaiting(true);
          sendJsonMessage({ message: "" });
        }
      },
      // the answer in progress is lost
      onClose: () => setIsWaiting(false),
      onMessage: ({ data }) => {
        const reply: Reply = JSON.parse(data);
        setIsWaiting(false);
        if (reply.message) {
          const message = reply.message;
          setMessages((messages) => [
            ...messages,
            { message, author: "bot", time: new Date() },
          ]);
          setSuggestions(reply.suggestions);
        }
      },
    },
    isReady,
  );
  const lastMessage = messages.at(-1);
  const failedMessage =
    !isWaiting && lastMessage?.author == "user"
      ? lastMessage.message
      : undefined;

  const send = (message: string) => {
    // the same question again after a failure
    const previous = failedMessage ? messages.slice(0, -1) : messages;
    setMessages([...previous, { message, author: "user", time: new Date() }]);
    setIsWaiting(true);
    // the server keeps nothing: a cut does not lose the discussion
    const history = previous.slice(-10).map((m) => ({
      type: m.author == "user" ? "user" : "assistant",
      message: m.message,
    }));
    sendJsonMessage({ message, history });
  };
  const isOpen = readyState == ReadyState.OPEN;
  return { messages, suggestions, isWaiting, isOpen, failedMessage, send };
};

const ChatPage = () => {
  const { t } = useTranslation();
  const { userConfig } = useUser();
  const { getTeam, getTeamName } = useCJoli();
  const { getRanking } = useApi();
  const { isLoading } = useQuery(getRanking(useUid()));
  const favoriteTeam = getTeam(userConfig.favoriteTeamId);
  const { messages, suggestions, isWaiting, isOpen, failedMessage, send } =
    // the favorite team is known with the ranking: a single welcome
    useChat(favoriteTeam?.id ?? 0, !isLoading);
  const { register, handleSubmit, resetField } = useForm<Message>();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.scrollTop = ref.current.scrollHeight;
    }
  }, [messages, isWaiting]);

  const firstQuestions = [
    ...(favoriteTeam
      ? [
          t("assistant.question4", "When does {{team}} play?", {
            team: getTeamName(favoriteTeam),
          }),
        ]
      : []),
    t("assistant.question1", "Who is first?"),
    t("assistant.question2", "What is the next match?"),
    t("assistant.question3", "What are the last results?"),
  ];
  const nextQuestions = messages.length > 0 ? suggestions : firstQuestions;
  const questions = failedMessage ? [failedMessage] : nextQuestions;

  const submit = ({ message }: Message) => {
    resetField("message");
    send(message);
  };
  return (
    <CJoliSection className="mb-0">
      {/* screen height without the header, the menu and the fixed buttons */}
      <CJoliCard className="flex h-[calc(100dvh-13.5rem)] min-h-72 flex-col md:h-[calc(100dvh-9.5rem)]">
        <div className="flex items-center gap-2 border-b border-separator px-4 py-2 font-bold">
          <Robot size={28} />
          <span>
            <Trans i18nKey="menu.assistant">Assistant</Trans>
          </span>
        </div>
        <div
          ref={ref}
          role="log"
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3"
        >
          {isOpen && !isWaiting && messages.length == 0 && (
            <p className="text-gray-600">
              <Trans i18nKey="assistant.welcome">
                Hello! Ask me about the matches, the results or the rankings of
                the tourney.
              </Trans>
            </p>
          )}
          {messages.map((m, i) => (
            <ChatMessage key={i} message={m} />
          ))}
          {isWaiting && (
            <span className="flex items-center gap-2 text-gray-600">
              <Spinner size="sm" color="current" />
              <Trans i18nKey="assistant.waiting">
                The assistant is writing…
              </Trans>
            </span>
          )}
          {failedMessage && (
            <span className="text-danger">
              <Trans i18nKey="assistant.error">
                The assistant did not answer: try again
              </Trans>
            </span>
          )}
          {!isOpen && (
            <span className="text-gray-600">
              <Trans i18nKey="assistant.connecting">Connecting…</Trans>
            </span>
          )}
          {isOpen && !isWaiting && (
            <div className="flex flex-wrap gap-2">
              {questions.map((question) => (
                <Button
                  key={question}
                  variant="outline"
                  className="h-auto min-h-10 py-2 whitespace-normal"
                  onPress={() => send(question)}
                >
                  {question}
                </Button>
              ))}
            </div>
          )}
        </div>
        <form
          onSubmit={handleSubmit(submit)}
          className="flex flex-wrap justify-between gap-2 border-t border-separator p-3"
        >
          <input
            {...register("message", { required: true })}
            aria-label={t("assistant.ask", "Ask your question")}
            placeholder={t("assistant.ask", "Ask your question")}
            autoComplete="off"
            maxLength={500}
            className="h-11 min-w-0 basis-full rounded-full border border-gray-400 px-4 text-base md:h-10 md:flex-1 md:basis-0"
          />
          <Button type="submit" isDisabled={!isOpen || isWaiting}>
            <Trans i18nKey="button.send">Send</Trans>
            <Send />
          </Button>
        </form>
        <p className="px-3 pb-2 text-center text-xs text-gray-600">
          <Trans i18nKey="assistant.notice">
            The answers are automatic and may contain mistakes
          </Trans>
        </p>
      </CJoliCard>
    </CJoliSection>
  );
};

export default ChatPage;
