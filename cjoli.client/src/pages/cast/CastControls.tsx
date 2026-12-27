import { ChevronLeft, ChevronRight } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import IconButton from "../../components/IconButton";

interface CastControlsProps {
  index: number;
  count: number;
  onChange: (index: number) => void;
}

const CastControls = ({ index, count, onChange }: CastControlsProps) => {
  const { t } = useTranslation();
  if (count <= 1) {
    return null;
  }
  return (
    <nav className="fixed bottom-2 left-1/2 z-40 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center rounded-full bg-white/80 text-black shadow-lg">
      <IconButton
        label={t("button.previous", "Previous")}
        onClick={() => onChange((index - 1 + count) % count)}
      >
        <ChevronLeft />
      </IconButton>
      <div className="flex min-w-0 flex-wrap justify-center">
        {[...Array(count).keys()].map((i) => (
          <button
            key={i}
            type="button"
            aria-label={`${i + 1} / ${count}`}
            aria-current={i == index}
            className="cursor-pointer p-1"
            onClick={() => onChange(i)}
          >
            <span
              className={`block size-2.5 rounded-full ${i == index ? "bg-team-secondary" : "bg-gray-400"}`}
            />
          </button>
        ))}
      </div>
      <IconButton
        label={t("button.next", "Next")}
        onClick={() => onChange((index + 1) % count)}
      >
        <ChevronRight />
      </IconButton>
    </nav>
  );
};

export default CastControls;
