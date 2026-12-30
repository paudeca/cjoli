import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Fullscreen,
  FullscreenExit,
  PauseFill,
  PlayFill,
} from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import IconButton from "../../components/IconButton";
import { usePath } from "../../hooks/useUid";

interface CastControlsProps {
  index: number;
  count: number;
  onChange: (index: number) => void;
  isPaused: boolean;
  onPause: () => void;
  isFullscreen?: boolean;
}

const DELAY = 3000;

// shown for a while after each move of the visitor
const useActivity = () => {
  const [isActive, setIsActive] = useState(true);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const show = () => {
      setIsActive(true);
      clearTimeout(id);
      id = setTimeout(() => setIsActive(false), DELAY);
    };
    show();
    const events = ["mousemove", "touchstart", "keydown"];
    events.forEach((e) => window.addEventListener(e, show));
    return () => {
      clearTimeout(id);
      events.forEach((e) => window.removeEventListener(e, show));
    };
  }, []);
  return isActive;
};

const useFullscreen = (isFullscreen?: boolean) => {
  const path = usePath();
  const { search } = useLocation();
  const navigate = useNavigate();
  const cast = `${path}cast${search}`;

  // the menu comes back when the visitor leaves with Escape
  useEffect(() => {
    if (!isFullscreen) return;
    const onChange = () => !document.fullscreenElement && navigate(cast);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [isFullscreen, navigate, cast]);

  return () => {
    if (!isFullscreen) {
      // refused by some browsers: the page without menu is still useful
      document.documentElement.requestFullscreen?.().catch(() => undefined);
      navigate(`${path}fullcast${search}`);
    } else if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      navigate(cast);
    }
  };
};

const CastControls = ({
  index,
  count,
  onChange,
  isPaused,
  onPause,
  isFullscreen,
}: CastControlsProps) => {
  const { t } = useTranslation();
  const toggleFullscreen = useFullscreen(isFullscreen);
  const isShown = useActivity() || isPaused;
  useEffect(() => {
    if (!isShown && isFullscreen) {
      document.body.style.cursor = "none";
      return () => {
        document.body.style.cursor = "";
      };
    }
  }, [isShown, isFullscreen]);
  return (
    <nav
      className={`fixed bottom-2 left-1/2 z-40 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center rounded-full bg-white/90 text-black shadow-lg ring-1 ring-black/10 transition-opacity ${isShown ? "" : "pointer-events-none opacity-0 focus-within:opacity-100"}`}
      data-testid="castControls"
    >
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
      <IconButton
        label={isPaused ? t("cast.play", "Resume") : t("cast.pause", "Pause")}
        onClick={onPause}
      >
        {isPaused ? <PlayFill size={20} /> : <PauseFill size={20} />}
      </IconButton>
      <IconButton
        label={
          isFullscreen
            ? t("cast.exitFullscreen", "Exit full screen")
            : t("cast.fullscreen", "Full screen")
        }
        onClick={toggleFullscreen}
      >
        {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
      </IconButton>
    </nav>
  );
};

export default CastControls;
