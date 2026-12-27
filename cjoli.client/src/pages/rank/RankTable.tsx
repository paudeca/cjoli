import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import { Trans } from "react-i18next";
import { ReactNode } from "react";

interface RankTableProps<T> {
  columns: {
    id: string;
    label: string;
    focus?: boolean;
    width: string;
    value: (val: T, index: number) => ReactNode;
  }[];
  datas: T[];
}

const RankTable = <T,>({ columns, datas }: RankTableProps<T>) => {
  return (
    <CJoliCard className="p-3">
      <CJoliTitle className="mb-2">
        <Trans i18nKey="rank.title">Ranking</Trans>
      </CJoliTitle>
      <div className="overflow-x-auto">
        <table className="cj-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.id}
                  style={{ width: c.width }}
                  className={c.focus ? "cj-focus" : ""}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {datas.map((data, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c.id} className={c.focus ? "cj-focus" : ""}>
                    {c.value(data, i)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CJoliCard>
  );
};

export default RankTable;
