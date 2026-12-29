import { Trans, useTranslation } from "react-i18next";
import { useCJoli } from "../../hooks/useCJoli";
import { Match } from "../../models";
import { getGroupRank } from "./matchSheet";

// what both teams did before this match, and the forecast
const BeforeMatch = ({ match }: { match: Match }) => {
  const { ranking, findTeam } = useCJoli();
  const { t } = useTranslation();
  const teams = [match.positionIdA, match.positionIdB].map((positionId) =>
    findTeam({ positionId }),
  );
  if (!ranking || !teams[0] || !teams[1]) return null;

  const { estimate } = match;
  const places = [
    t("rank.first", "1st"),
    t("rank.second", "2nd"),
    t("rank.third", "3rd"),
  ];
  const sides = teams.map((team) => {
    const group = getGroupRank(ranking, team!.id, match.squadId);
    return {
      score: ranking.scores.scoreTeams[team!.id],
      rank:
        group &&
        `${places[group.rank - 1] ?? t("rank.rankth", { rank: group.rank })} · ${group.squad.name}`,
    };
  });
  const rows = [
    ...(sides.some(({ score }) => score?.game)
      ? [
          {
            label: t("rank.ranking", "Ranking"),
            values: sides.map(({ rank }) => rank ?? "-"),
          },
          {
            label: t("rank.win", "Victories"),
            values: sides.map(({ score }) => score?.win ?? 0),
          },
          {
            label: t("rank.neutral", "Drawn games"),
            values: sides.map(({ score }) => score?.neutral ?? 0),
          },
          {
            label: t("rank.loss", "Defeats"),
            values: sides.map(({ score }) => score?.loss ?? 0),
          },
        ]
      : []),
    ...(estimate
      ? [
          {
            label: t("match.forecast", "Forecast"),
            values: [estimate.scoreA, estimate.scoreB],
          },
        ]
      : []),
  ];
  if (rows.length == 0) return null;
  return (
    <section data-testid="beforeMatch">
      <h2 className="mb-1 text-center font-semibold">
        <Trans i18nKey="match.before">Before the match</Trans>
      </h2>
      <table className="w-full table-fixed text-center">
        <tbody className="divide-y divide-separator">
          {rows.map(({ label, values }) => (
            <tr key={label}>
              <td className="py-2 font-semibold">{values[0]}</td>
              <th scope="row" className="py-2 font-normal text-gray-600">
                {label}
              </th>
              <td className="py-2 font-semibold">{values[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

export default BeforeMatch;
