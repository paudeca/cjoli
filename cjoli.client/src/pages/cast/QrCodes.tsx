import { useTranslation } from "react-i18next";
import QrCode from "../../components/QrCode";
import { useCJoli } from "../../hooks/useCJoli";
import { useShareUrls } from "../../hooks/useShareUrls";
import { isOpen } from "../forecast/upcoming";

const QrCodes = () => {
  const { site, photos, forecasts } = useShareUrls();
  const { matches } = useCJoli();
  const { t } = useTranslation();
  const codes = [
    { value: site, label: t("cast.follow", "Follow the tourney") },
    { value: photos, label: t("gallery.sendPhoto", "Send your photos") },
    ...(matches.some(isOpen)
      ? [
          {
            value: forecasts,
            label: t("cast.forecast", "Guess the scores!"),
          },
        ]
      : []),
  ];
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-[1em] text-center">
      {codes.map(({ value, label }) => (
        <figure key={label} className="flex min-w-0 flex-col items-center">
          <QrCode
            value={value}
            label={label}
            className="size-[13em] max-w-full"
          />
          <figcaption className="font-bold">{label}</figcaption>
          <span className="max-w-full truncate text-[0.7em] text-gray-600">
            {value.replace(/^https?:\/\//, "")}
          </span>
        </figure>
      ))}
    </div>
  );
};

export default QrCodes;
