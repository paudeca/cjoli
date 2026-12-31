import { useTranslation } from "react-i18next";

const RESULTS = {
  win: { label: "V", className: "bg-win text-white" },
  draw: { label: "N", className: "bg-draw text-black" },
  loss: { label: "D", className: "bg-loss text-white" },
};

interface ResultBadgeProps {
  result: keyof typeof RESULTS;
  isSimulation?: boolean;
  // in place of the letter
  score?: string;
}

const ResultBadge = ({ result, isSimulation, score }: ResultBadgeProps) => {
  const { t } = useTranslation();
  const names = {
    win: t("rank.win", "Victories"),
    draw: t("rank.neutral", "Drawn games"),
    loss: t("rank.loss", "Defeats"),
  };
  const { label, className } = RESULTS[result];
  return (
    <span
      role="img"
      aria-label={[names[result], score].filter(Boolean).join(" ")}
      className={`flex h-8 shrink-0 items-center justify-center rounded-lg font-bold whitespace-nowrap ${score ? "px-1.5" : "w-8"} ${className} ${isSimulation ? "opacity-60" : ""}`}
    >
      {score ?? label}
    </span>
  );
};

export default ResultBadge;
