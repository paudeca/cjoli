import { Dash, Plus } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import { MAX_SCORE } from "../pages/match/matchSheet";

interface ScoreStepperProps {
  name: string;
  side: "A" | "B";
  value: string;
  onChange: (value: string) => void;
}

const ScoreStepper = ({ name, side, value, onChange }: ScoreStepperProps) => {
  const { t } = useTranslation();
  const count = Number(value) || 0;
  const className =
    "inline-flex size-12 cursor-pointer items-center justify-center rounded-full bg-gray-200 text-2xl hover:bg-gray-300 focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-default disabled:opacity-40";
  return (
    <span className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        className={className}
        aria-label={`-1 ${name}`}
        disabled={count == 0}
        onClick={() => onChange(`${count - 1}`)}
      >
        <Dash />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min="0"
        max={MAX_SCORE}
        aria-label={`${t("rank.score", "Score")} ${name}`}
        data-testid={`score${side}`}
        className="w-14 rounded-lg text-center text-3xl font-bold [appearance:textfield] focus:outline-2 focus:outline-focus [&::-webkit-inner-spin-button]:appearance-none"
        value={value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        className={className}
        aria-label={`+1 ${name}`}
        disabled={count >= MAX_SCORE}
        onClick={() => onChange(`${count + 1}`)}
      >
        <Plus />
      </button>
    </span>
  );
};

export default ScoreStepper;
