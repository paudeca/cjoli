import { Button, Modal } from "@heroui/react";
import { MouseEvent, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Flag, Share } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import IconButton from "../../components/IconButton";
import { useToast } from "../../hooks/useToast";
import { Message } from "../../models";

interface PhotoViewerProps {
  photos: Message[];
  // also counts the photos not loaded yet
  total: number;
  start: number;
  onClose: () => void;
  onLoadMore: () => void;
  onReport?: (photo: Message) => void;
}

// full screen: swipe to change the photo, click to zoom
const PhotoViewer = ({
  photos,
  total,
  start,
  onClose,
  onLoadMore,
  onReport,
}: PhotoViewerProps) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const slides = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isReporting, setIsReporting] = useState(false);
  const photo = photos[index];

  const show = (target: number, behavior: ScrollBehavior) =>
    slides.current?.children[target]?.scrollIntoView({
      behavior,
      inline: "start",
    });

  useEffect(() => {
    show(start, "instant");
  }, [start]);

  useEffect(() => {
    if (index >= photos.length - 3) {
      onLoadMore();
    }
    // when the photo changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key == "ArrowLeft") show(index - 1, "smooth");
      if (key == "ArrowRight") show(index + 1, "smooth");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index]);

  const onScroll = () => {
    const { scrollLeft, clientWidth } = slides.current!;
    const target = Math.round(scrollLeft / clientWidth);
    if (target != index) {
      setIndex(target);
      setIsZoomed(false);
      setIsReporting(false);
    }
  };

  // on the clicked point
  const zoom = ({
    currentTarget: image,
    clientX,
    clientY,
  }: MouseEvent<HTMLImageElement>) => {
    const { left, top, width, height } = image.getBoundingClientRect();
    const x = (clientX - left) / width;
    const y = (clientY - top) / height;
    setIsZoomed(!isZoomed);
    // once the photo has its new size
    requestAnimationFrame(() => {
      const slide = image.parentElement!;
      slide.scrollLeft = x * image.offsetWidth - slide.clientWidth / 2;
      slide.scrollTop = y * image.offsetHeight - slide.clientHeight / 2;
    });
  };

  const share = async () => {
    const url = photo.mediaUrl;
    if (navigator.share) {
      // rejected when the menu is closed without a choice
      await navigator.share({ url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      showToast("success", t("gallery.linkCopied", "Link copied"));
    }
  };

  const arrow = "absolute top-1/2 -translate-y-1/2 bg-black/50 text-white";

  return (
    <Modal isOpen onOpenChange={(open) => !open && onClose()}>
      <Modal.Backdrop>
        <Modal.Container size="full">
          <Modal.Dialog
            aria-label={t("menu.gallery", "Photos")}
            className="flex flex-col gap-0 bg-black p-0 text-white"
          >
            <div className="flex min-h-14 items-center gap-2 px-3 pr-14">
              <span className="mr-auto" aria-live="polite">
                {t("gallery.position", {
                  n: index + 1,
                  total,
                  defaultValue: "{{n}} of {{total}}",
                })}
              </span>
              <Button size="sm" onPress={share}>
                <Share />
                {t("button.share", "Share")}
              </Button>
              {onReport && (
                <Button size="sm" onPress={() => setIsReporting(true)}>
                  <Flag />
                  {t("gallery.report", "Report")}
                </Button>
              )}
            </div>
            <Modal.CloseTrigger />
            {isReporting && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-center gap-2 bg-white p-3 text-black"
              >
                {t(
                  "gallery.reportConfirm",
                  "Ask to remove this photo? An administrator will decide.",
                )}
                <Button size="sm" onPress={() => onReport?.(photo)}>
                  {t("button.yes", "Yes")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onPress={() => setIsReporting(false)}
                >
                  {t("button.no", "No")}
                </Button>
              </div>
            )}
            <div className="relative min-h-0 flex-1">
              <div
                ref={slides}
                onScroll={onScroll}
                className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
              >
                {photos.map(({ id, mediaUrl }, i) => {
                  const isLarge = isZoomed && i == index;
                  return (
                    <div
                      key={id}
                      className="flex h-full w-full shrink-0 snap-start snap-always overflow-auto overscroll-contain"
                    >
                      <img
                        src={mediaUrl}
                        alt=""
                        loading="lazy"
                        onClick={zoom}
                        className={`m-auto ${isLarge ? "w-[250%] max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in"}`}
                      />
                    </div>
                  );
                })}
              </div>
              {index > 0 && (
                <IconButton
                  label={t("button.previous", "Previous")}
                  className={`${arrow} left-2 max-md:hidden`}
                  onClick={() => show(index - 1, "smooth")}
                >
                  <ChevronLeft />
                </IconButton>
              )}
              {index < photos.length - 1 && (
                <IconButton
                  label={t("button.next", "Next")}
                  className={`${arrow} right-2 max-md:hidden`}
                  onClick={() => show(index + 1, "smooth")}
                >
                  <ChevronRight />
                </IconButton>
              )}
            </div>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
};

export default PhotoViewer;
