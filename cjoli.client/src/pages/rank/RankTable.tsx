import CJoliCard, { CJoliTitle } from "../../components/CJoliCard";
import { ReactNode } from "react";

interface RankTableProps<T> {
  title: string;
  columns: {
    id: string;
    label: string;
    focus?: boolean;
    width: string;
    value: (val: T, index: number) => ReactNode;
  }[];
  datas: T[];
  isMine?: (val: T) => boolean;
  children?: ReactNode;
}

const RankTable = <T,>({
  title,
  columns,
  datas,
  isMine,
  children,
}: RankTableProps<T>) => {
  return (
    <CJoliCard className="p-3">
      <CJoliTitle className="mb-2">{title}</CJoliTitle>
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
              <tr
                key={i}
                aria-current={isMine?.(data) || undefined}
                className="aria-[current]:font-bold aria-[current]:text-team-title"
              >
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
      {children}
    </CJoliCard>
  );
};

export default RankTable;
