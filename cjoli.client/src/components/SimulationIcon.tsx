import { Chip } from "@heroui/react";
import { Alt, Trash } from "react-bootstrap-icons";
import ButtonLoading from "./ButtonLoading";
import { Trans, useTranslation } from "react-i18next";
import CJoliPopover from "./CJoliPopover";
import CJoliTooltip from "./CJoliTooltip";

interface SimulationIconProps {
  show: boolean;
  title?: string;
  onRemove?: () => Promise<void>;
}

const SimulationIcon = ({ show, title, onRemove }: SimulationIconProps) => {
  const { t } = useTranslation();
  const label = title ?? t("simulation.tooltip", "Simulation");

  if (!show) {
    return null;
  }
  const badge = (
    <Chip className="mx-1">
      <Alt />
    </Chip>
  );
  if (!onRemove) {
    return <CJoliTooltip info={label}>{badge}</CJoliTooltip>;
  }
  return (
    <CJoliPopover label={label} trigger={badge} title={label}>
      {(close) => (
        <div className="flex items-center">
          <Trans i18nKey="simulation.removeAll">Remove all simulations</Trans>
          <ButtonLoading
            variant="danger"
            label={t("button.delete", "Delete")}
            onClick={async () => {
              await onRemove();
              close();
            }}
          >
            <Trash />
          </ButtonLoading>
        </div>
      )}
    </CJoliPopover>
  );
};

export default SimulationIcon;
