import { useParams } from "react-router-dom";

// hosts that serve the tourney list; any other first host label is a tourney uid
const NO_UID_HOSTS = ["61c140aa187f", "www", "cjoli-hockey", "cjolihockey", "cjolifront", "cjoliserver"];

export const getUidDomain = () => {
  const uidDomain = window.location.host.split(".")[0];
  return uidDomain && !NO_UID_HOSTS.includes(uidDomain) && !uidDomain.startsWith("localhost")
    ? uidDomain
    : undefined;
};

const useUid = () => {
  const { uid } = useParams();

  return getUidDomain() ?? uid!;
};

export const usePath = () => {
  const uid = useUid();
  return getUidDomain() ? "/" : `/${uid}/`;
};

export default useUid;
