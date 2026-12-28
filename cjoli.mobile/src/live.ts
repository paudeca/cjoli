const MAX_DELAY = 60000;

// calls onUpdate as soon as a score of the tourney changes, returns a function to stop.
// The connection comes back alone after a cut, like on the website.
export const listenRanking = (
  server: string,
  uid: string,
  onUpdate: () => void,
) => {
  let socket: WebSocket;
  let timer: ReturnType<typeof setTimeout>;
  let retries = 0;
  let isCut = false;
  let isStopped = false;

  const connect = () => {
    socket = new WebSocket(`${server.replace(/^http/, "ws")}/server/ws`);
    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "selectTourney", uid }));
      // the scores changed during the cut
      if (isCut) onUpdate();
      isCut = false;
      retries = 0;
    };
    socket.onmessage = ({ data }) => {
      if (JSON.parse(data).type == "updateRanking") onUpdate();
    };
    // also called when the connection fails
    socket.onclose = () => {
      if (isStopped) return;
      isCut = true;
      timer = setTimeout(connect, Math.min(1000 * 2 ** retries++, MAX_DELAY));
    };
  };
  connect();

  return () => {
    isStopped = true;
    clearTimeout(timer);
    socket.close();
  };
};
