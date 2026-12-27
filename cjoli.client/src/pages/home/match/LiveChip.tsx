import { Chip } from "@heroui/react";
import { Trans } from "react-i18next";

const LiveChip = () => (
  <Chip variant="primary" color="danger" size="sm" className="mx-1">
    <Trans i18nKey="match.live">Live</Trans>
  </Chip>
);

export default LiveChip;
