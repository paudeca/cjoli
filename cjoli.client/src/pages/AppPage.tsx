import { buttonVariants } from "@heroui/react";
import { Download } from "react-bootstrap-icons";
import { Trans } from "react-i18next";
import CJoliCard, { CJoliTitle } from "../components/CJoliCard";
import CJoliSection from "../components/CJoliSection";
import { isAndroid } from "../hooks/useScreenSize";

// replaced for each version, without a new delivery of the site
const APK_URL = "https://cjolistorage.blob.core.windows.net/app/cjoli.apk";

const AppPage = () => (
  <CJoliSection>
    <CJoliCard className="flex flex-col items-start gap-4 p-4">
      <CJoliTitle>
        <Trans i18nKey="app.title">CJoli on Android</Trans>
      </CJoliTitle>
      <p>
        <Trans i18nKey="app.description">
          Follow your team: scores, rankings, photos, and a notification when a
          match starts and ends.
        </Trans>
      </p>
      {isAndroid() ? (
        <>
          <a href={APK_URL} className={buttonVariants({ variant: "primary" })}>
            <Download />
            <Trans i18nKey="app.download">Download the app</Trans>
          </a>
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              <Trans i18nKey="app.step1">Open the downloaded file.</Trans>
            </li>
            <li>
              <Trans i18nKey="app.step2">
                Android asks for your permission, because the app does not come
                from the Play Store: allow your browser to install it.
              </Trans>
            </li>
            <li>
              <Trans i18nKey="app.step3">
                Open CJoli and touch the star of your team.
              </Trans>
            </li>
          </ol>
          <p className="text-sm text-gray-600">
            <Trans i18nKey="app.note">
              To update the app, download it again here.
            </Trans>
          </p>
        </>
      ) : (
        <p>
          <Trans i18nKey="app.androidOnly">
            The app is for Android phones: open this page on your phone. On
            iPhone, use this website.
          </Trans>
        </p>
      )}
    </CJoliCard>
  </CJoliSection>
);

export default AppPage;
