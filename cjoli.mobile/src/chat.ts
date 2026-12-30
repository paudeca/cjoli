import { language } from "./i18n.ts";
import { openSocket } from "./live.ts";

export interface ChatMessage {
  type: "user" | "assistant";
  message: string;
}

// without message: the server has no answer
export interface ChatReply {
  message?: string | null;
  suggestions: string[];
}

export interface ChatState {
  messages: ChatMessage[];
  suggestions: string[];
  isOpen: boolean;
  isWaiting: boolean;
}

export const EMPTY_CHAT: ChatState = {
  messages: [],
  suggestions: [],
  isOpen: false,
  isWaiting: false,
};

// the question without answer, to ask again
export const getFailedMessage = ({ messages, isWaiting }: ChatState) => {
  const last = messages.at(-1);
  return !isWaiting && last?.type == "user" ? last.message : undefined;
};

// the discussion with the assistant of the website. It is kept here: the server forgets it
export const createChat = (onChange: (state: ChatState) => void) => {
  let state = EMPTY_CHAT;
  let send: ((message: object) => void) | undefined;
  const update = (change: Partial<ChatState>) => {
    state = { ...state, ...change };
    onChange(state);
  };

  return {
    connect: (server: string, uid: string, teamId = 0) => {
      const socket = openSocket(
        `${server}/chat/${encodeURIComponent(uid)}/ws?lang=${language}&favoriteTeamId=${teamId}`,
        {
          onOpen: () => {
            const isNew = state.messages.length == 0;
            update({ isOpen: true, isWaiting: isNew });
            // asks for the welcome
            if (isNew) socket.send({ message: "" });
          },
          onMessage: (data) => {
            const { message, suggestions }: ChatReply = JSON.parse(data);
            update({
              isWaiting: false,
              ...(message && {
                messages: [...state.messages, { type: "assistant", message }],
                suggestions,
              }),
            });
          },
          // the answer in progress is lost
          onCut: () => update({ isOpen: false, isWaiting: false }),
        },
      );
      send = socket.send;
      return () => {
        socket.stop();
        update({ isOpen: false, isWaiting: false });
      };
    },
    ask: (message: string) => {
      if (!state.isOpen || state.isWaiting) return;
      const previous = getFailedMessage(state)
        ? state.messages.slice(0, -1)
        : state.messages;
      update({
        messages: [...previous, { type: "user", message }],
        isWaiting: true,
      });
      send?.({ message, history: previous.slice(-10) });
    },
  };
};
