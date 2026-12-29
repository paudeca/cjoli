import dayjs from "dayjs";
import { Trans } from "react-i18next";
import { Match } from "../../models";

const BeforeMatch = ({ match }: { match: Match }) => {
  const time = dayjs(match.time);
  const { teamIdA, teamIdB, estimate } = match;
  return (
    <div className="text-center" data-testid="beforeMatch">
      <div className="text-4xl font-bold">{time.format("LT")}</div>
      <div className="text-gray-600">{time.fromNow()}</div>
      {!!teamIdA && !!teamIdB && estimate && (
        <div className="mt-2 text-gray-600">
          <Trans i18nKey="match.forecast">Forecast</Trans> : {estimate.scoreA} –{" "}
          {estimate.scoreB}
        </div>
      )}
    </div>
  );
};

export default BeforeMatch;
