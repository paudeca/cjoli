import { useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@heroui/react";
import { Person, Robot, Send } from "react-bootstrap-icons";
import { useForm } from "react-hook-form";
import useWebSocket, { ReadyState } from "react-use-websocket";
import dayjs from "dayjs";
import useUid from "../hooks/useUid";
import { Trans, useTranslation } from "react-i18next";
import { useUser } from "../hooks/useUser";
import CJoliCard from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";

interface Message {
  message: string;
  author: "bot" | "user";
  time: Date;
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

const ChatPage = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const uid = useUid();
  const { t, i18n } = useTranslation();
  const { user } = useUser();
  const params = [
    { key: "lang", value: i18n.resolvedLanguage },
    { key: "login", value: user?.login },
  ];
  const url = `${server}/chat/${uid}/ws?${new URLSearchParams(
    params
      .filter((p) => p.value)
      .map((p) => `${p.key}=${encodeURI(p.value!)}`)
      .join("&"),
  ).toString()}`;
  const { sendMessage, lastMessage, readyState } = useWebSocket<{
    message: string;
  }>(url);
  useEffect(() => {
    if (lastMessage != null) {
      setMessages((messages) => [
        ...messages,
        {
          message: lastMessage.data,
          author: "bot",
          time: new Date(),
        },
      ]);
    }
  }, [lastMessage, setMessages]);
  const { register, handleSubmit, resetField } = useForm<Message>();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.scrollTop = ref.current.scrollHeight;
    }
  }, [messages]);

  const isOpen = readyState == ReadyState.OPEN;
  // it also writes the first message
  // shortcut: waits for ever if the server has no answer, send an error from it if it happens
  const isWaiting = isOpen && messages.at(-1)?.author != "bot";
  const questions = [
    t("assistant.question1", "Who is first?"),
    t("assistant.question2", "What is the next match?"),
    t("assistant.question3", "What are the last results?"),
  ];

  const send = (message: string) => {
    setMessages([...messages, { message, author: "user", time: new Date() }]);
    sendMessage(message);
  };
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
          {readyState == ReadyState.CLOSED && (
            <span className="text-danger">
              <Trans i18nKey="assistant.closed">
                The assistant has stopped: reload the page
              </Trans>
            </span>
          )}
          {isOpen &&
            !isWaiting &&
            !messages.some((m) => m.author == "user") && (
              <div className="flex flex-wrap gap-2">
                {questions.map((question) => (
                  <Button
                    key={question}
                    variant="outline"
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
            className="h-11 min-w-0 basis-full rounded-full border border-gray-400 px-4 text-base md:h-10 md:flex-1 md:basis-0"
          />
          <Button type="submit" isDisabled={!isOpen}>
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
