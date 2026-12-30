const MAX_DELAY = 60000;

interface SocketHandlers {
  onOpen: () => void;
  onMessage: (data: string) => void;
  onCut?: () => void;
}

// the connection comes back alone after a cut, like on the website
export const openSocket = (
  url: string,
  { onOpen, onMessage, onCut }: SocketHandlers,
) => {
  let socket: WebSocket;
  let timer: ReturnType<typeof setTimeout>;
  let retries = 0;
  let isStopped = false;

  const connect = () => {
    socket = new WebSocket(url.replace(/^http/, "ws"));
    socket.onopen = () => {
      // stopped while it was connecting
      if (isStopped) return;
      retries = 0;
      onOpen();
    };
    socket.onmessage = ({ data }) => {
      if (!isStopped) onMessage(data);
    };
    // also called when the connection fails
    socket.onclose = () => {
      if (isStopped) return;
      onCut?.();
      timer = setTimeout(connect, Math.min(1000 * 2 ** retries++, MAX_DELAY));
    };
  };
  connect();

  return {
    send: (message: object) => socket.send(JSON.stringify(message)),
    stop: () => {
      isStopped = true;
      clearTimeout(timer);
      socket.close();
    },
  };
};

// calls onUpdate as soon as a score of the tourney changes, returns a function to stop
export const listenRanking = (
  server: string,
  uid: string,
  onUpdate: () => void,
) => {
  let isCut = false;
  const { send, stop } = openSocket(`${server}/server/ws`, {
    onOpen: () => {
      send({ type: "selectTourney", uid });
      // the scores changed during the cut
      if (isCut) onUpdate();
      isCut = false;
    },
    onMessage: (data) => {
      if (JSON.parse(data).type == "updateRanking") onUpdate();
    },
    onCut: () => {
      isCut = true;
    },
  });
  return stop;
};
