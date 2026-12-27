import { Button, Chip } from "@heroui/react";
import { useCJoli } from "../hooks/useCJoli";
import { useForm } from "react-hook-form";
import { Position } from "../models";
import * as cjoliService from "../services/cjoliService";
import useUid from "../hooks/useUid";
import { useUser } from "../hooks/useUser";
import { Trans, useTranslation } from "react-i18next";
import CJoliPopover from "./CJoliPopover";
import CJoliTooltip from "./CJoliTooltip";

const PenaltyForm = ({
  position,
  close,
}: {
  position: Position;
  close: () => void;
}) => {
  const { loadRanking } = useCJoli();
  const uid = useUid();
  const { register, handleSubmit } = useForm<Position>({ values: position });

  const submit = async (position: Position) => {
    const ranking = await cjoliService.updatePosition(uid, position);
    loadRanking(ranking);
    close();
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-3">
      <label className="flex items-center gap-3">
        <Trans i18nKey="penalty.label">Penalties</Trans>
        <input
          type="number"
          min={-99}
          max={99}
          className="h-10 w-20 rounded-lg border border-border px-2 text-base"
          {...register("penalty")}
        />
      </label>
      <div className="flex gap-2">
        <Button size="sm" type="submit">
          <Trans i18nKey="button.save">Save</Trans>
        </Button>
        <Button size="sm" variant="outline" onPress={close}>
          <Trans i18nKey="button.close">Close</Trans>
        </Button>
      </div>
    </form>
  );
};

const PenaltyIcon = ({ positionId }: { positionId: number }) => {
  const { getPosition } = useCJoli();
  const { isAdmin } = useUser();
  const { t } = useTranslation();

  const position = getPosition(positionId)!;
  const hasPenalty = position.penalty != 0;

  if (!hasPenalty && !isAdmin) {
    return null;
  }

  const badge = (
    <Chip
      variant={hasPenalty ? "primary" : "soft"}
      color={
        hasPenalty ? (position.penalty > 0 ? "danger" : "success") : "warning"
      }
      className="ms-1"
    >
      {-position.penalty}P
    </Chip>
  );
  const label = t("penalty.tooltip", { count: position.penalty });

  return isAdmin ? (
    <CJoliPopover label={label} trigger={badge} hideClose>
      {(close) => <PenaltyForm position={position} close={close} />}
    </CJoliPopover>
  ) : (
    <CJoliTooltip info={label}>{badge}</CJoliTooltip>
  );
};

export default PenaltyIcon;
