import { useCJoli } from "./useCJoli";
import { usePath } from "./useUid";

// the addresses given by the QR codes
export const useShareUrls = () => {
  const { tourney } = useCJoli();
  const site = `${window.location.origin}${usePath()}`;
  const phone = tourney?.whatsappNumber?.replace(/\D/g, "");
  const whatsapp = phone ? `https://wa.me/${phone}` : undefined;
  return {
    site: site.replace(/\/$/, ""),
    whatsapp,
    forecasts: `${site}forecast`,
    photos: whatsapp ?? `${site}gallery`,
  };
};
