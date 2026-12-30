import dayjs from "dayjs";
import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CJoliTitle } from "../../components/CJoliCard";
import useScreenSize from "../../hooks/useScreenSize";
import { Message } from "../../models";

interface PhotoGridProps {
  photos: Message[];
  onOpen: (index: number) => void;
  // under each photo
  renderActions?: (photo: Message) => ReactNode;
}

// a title for each day, the last one first like the photos
const PhotoGrid = ({ photos, onOpen, renderActions }: PhotoGridProps) => {
  const { isMobile } = useScreenSize();
  const { t } = useTranslation();
  const count = isMobile ? 2 : 4;
  const getDay = (photo: Message) => dayjs(photo.time).format("YYYY-MM-DD");
  const days = [...new Set(photos.map(getDay))];

  return days.map((day) => (
    <div key={day} className="mb-6">
      <CJoliTitle className="mb-3">
        <span className="inline-block first-letter:uppercase">
          {dayjs(day).format("dddd LL")}
        </span>
      </CJoliTitle>
      <div className="flex gap-3">
        {[...Array(count).keys()].map((col) => (
          <div key={col} className="flex min-w-0 flex-1 flex-col gap-3">
            {photos
              .filter((photo) => getDay(photo) == day)
              .filter((_, i) => i % count == col)
              .map((photo) => (
                <div key={photo.id}>
                  <button
                    type="button"
                    aria-label={t("gallery.open", "Enlarge the photo")}
                    className="block w-full cursor-pointer"
                    onClick={() => onOpen(photos.indexOf(photo))}
                  >
                    <img
                      src={photo.thumbUrl ?? photo.mediaUrl}
                      alt=""
                      loading="lazy"
                      className="w-full rounded-xl"
                    />
                  </button>
                  {renderActions?.(photo)}
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  ));
};

export default PhotoGrid;
