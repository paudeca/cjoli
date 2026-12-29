import { Button } from "@heroui/react";
import CJoliCard from "../../components/CJoliCard";
import CJoliSection from "../../components/CJoliSection";
import CJoliTabs from "../../components/CJoliTabs";
import Loading from "../../components/Loading";
import { EventPhase, Match, Phase } from "../../models";
import dayjs from "dayjs";
import { useCJoli } from "../../hooks/useCJoli";
import { useDay } from "../../hooks/useDay";
import useUid from "../../hooks/useUid";
import MatchRow from "./match/MatchRow";
import { friendlyToMatch } from "./match/friendlyToMatch";
import { useParams } from "react-router-dom";
import { useMatch } from "../../hooks/useMatch";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "react-bootstrap-icons";
import { useTranslation } from "react-i18next";
import EventRow from "./match/EventRow";
import { useTeamFilter } from "./match/useTeamFilter";
import useScreenSize from "../../hooks/useScreenSize";

type MatchEvent = (Match | EventPhase) & { type: string; location?: string };

interface MatchesStackProps {
  phase: Phase;
  modeCast?: boolean;
}
// eslint-disable-next-line max-lines-per-function
const MatchesStack = ({ phase, modeCast }: MatchesStackProps) => {
  const { matches, classNamesCast } = useCJoli();
  const { daySelected, selectDay } = useDay();
  const { isMobile } = useScreenSize();
  const { events } = phase;
  const uid = useUid();
  const { squadId } = useParams();
  const { t } = useTranslation();
  const [showDone, setShowDone] = useState(true);
  const { hasMyTeam, onlyMine, setOnlyMine, isFiltered } = useTeamFilter();

  const filter = useCallback(
    (match: Match) =>
      match.phaseId == phase.id &&
      (!squadId || parseInt(squadId) == match.squadId) &&
      isFiltered([match.positionIdA, match.positionIdB], true),
    [phase, squadId, isFiltered],
  );

  const filterEvent = useCallback(
    (event: EventPhase) =>
      (!squadId ||
        event.positionIds.length == 0 ||
        event.squadIds.includes(parseInt(squadId))) &&
      isFiltered(event.positionIds, event.eventType == "Friendly"),
    [squadId, isFiltered],
  );

  const datas = useMemo(() => {
    const filtered: MatchEvent[] = [
      ...matches.filter(filter).map((m) => ({ ...m, type: "match" })),
      ...events.filter(filterEvent).map((e) => ({ ...e, type: "event" })),
    ];

    const datas = filtered.reduce<Record<string, MatchEvent[]>>((acc, m) => {
      const time = dayjs(m.time);
      const date = time.format("YYYY-MM-DD");
      const list = [...(acc[date] || []), m];
      // eslint-disable-next-line complexity
      list.sort((a, b) => {
        if (a.time < b.time) return -1;
        else if (a.time > b.time) return 1;
        else if (uid == "rouen2025") {
          if (a.location == "Olympique Seine") {
            return -1;
          } else if (b.location == "Olympique Seine") {
            return 1;
          } else if (a.location == "Olympique Surfaceuse") {
            return -1;
          } else if (b.location == "Olympique Surfaceuse") {
            return 1;
          } else if (a.location == "Balester Restaurant") {
            return -1;
          } else if (b.location == "Balester Restaurant") {
            return 1;
          } else {
            return a.location && b.location && a.location > b.location ? -1 : 1;
          }
        } else if (uid == "lyon2025") {
          if (a.location == "Surfaceuse") {
            return -1;
          } else if (b.location == "Surfaceuse") {
            return 1;
          } else if (a.location == "Centre") {
            return -1;
          } else if (b.location == "Centre") {
            return 1;
          } else {
            return a.location && b.location && a.location > b.location ? -1 : 1;
          }
        } else if (a.location && b.location && a.location > b.location)
          return 1;
        else return -1;
      });
      return { ...acc, [date]: list };
    }, {});
    return datas;
  }, [filter, filterEvent, matches, events]);

  const keys = useMemo(() => {
    const keys = Object.keys(datas);
    keys.sort();
    return keys;
  }, [datas]);

  useEffect(() => {
    if (keys && keys.length > 0 && !keys.includes(daySelected)) {
      let i = 0;
      while (
        keys[i] &&
        !datas[keys[i]].some((me) => me.type == "match") &&
        i < keys.length
      ) {
        i++;
      }
      selectDay(keys[i]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys, selectDay]);

  const upperFirstLetter = (value: string) => {
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  const { saveMatch, updateMatch, clearMatch, register } = useMatch(uid);

  const hasLocation = useMemo(
    () => matches.some((m) => !!m.location),
    [matches],
  );

  const renderRow = (me: MatchEvent, index: number, rowSpan: number) => {
    const isFriendly =
      me.type == "event" && (me as EventPhase).eventType == "Friendly";
    if (me.type == "event" && !isFriendly) {
      return (
        <EventRow
          key={`event-${me.id}`}
          index={index}
          rowSpan={rowSpan}
          event={me as EventPhase}
          hasLocation={hasLocation}
          modeCast={modeCast}
        />
      );
    }
    return (
      <MatchRow
        key={`${me.type}-${me.id}`}
        index={index}
        match={
          isFriendly
            ? friendlyToMatch(me as EventPhase, phase.id)
            : (me as Match)
        }
        rowSpan={rowSpan}
        saveMatch={saveMatch}
        updateMatch={updateMatch}
        clearMatch={clearMatch}
        register={register}
        hasLocation={hasLocation}
        modeCast={modeCast}
      />
    );
  };

  const isDone = (me: MatchEvent) =>
    me.type == "match"
      ? (me as Match).done
      : (me as EventPhase).eventType == "Friendly" &&
        friendlyToMatch(me as EventPhase, phase.id).done;

  // during the day, the finished matches and the events before the last of them
  // can be hidden, to see first the match being played
  const getFolded = (key: string, items: MatchEvent[]) => {
    const lastDone = items.filter(isDone).at(-1);
    const isMatch = (me: MatchEvent) =>
      me.type == "match" || (me as EventPhase).eventType == "Friendly";
    const isInProgress =
      !modeCast &&
      key == dayjs().format("YYYY-MM-DD") &&
      items.some((me) => isMatch(me) && !isDone(me));
    return (me: MatchEvent) =>
      isInProgress &&
      !!lastDone &&
      (isMatch(me) ? isDone(me) : me.time < lastDone.time);
  };

  const renderDay = (key: string) => {
    const items = datas[key];
    const isFolded = getFolded(key, items);
    const countDone = items.filter((me) => isFolded(me) && isDone(me)).length;
    const visible = showDone ? items : items.filter((me) => !isFolded(me));
    const byTime = visible.reduce<Record<string, MatchEvent[]>>((acc, m) => {
      const time = dayjs(m.time).format("LT");
      return { ...acc, [time]: [...(acc[time] || []), m] };
    }, {});
    const rows = Object.values(byTime).flatMap((list) =>
      list.map((me, i) => renderRow(me, i, list.length)),
    );
    return (
      <>
        {countDone > 0 && (
          <Button
            variant="outline"
            className="mb-2 w-full"
            aria-expanded={showDone}
            data-testid="doneMatches"
            onPress={() => setShowDone(!showDone)}
          >
            {t("match.doneMatches", {
              count: countDone,
              defaultValue_one: "{{count}} finished match",
              defaultValue_other: "{{count}} finished matches",
            })}
            {showDone ? <ChevronUp /> : <ChevronDown />}
          </Button>
        )}
        {isMobile ? (
          <div className="flex flex-col gap-2">{rows}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className={`cj-table ${classNamesCast.table ?? ""}`}>
              <tbody>{rows}</tbody>
            </table>
          </div>
        )}
      </>
    );
  };

  const day = keys.includes(daySelected) ? daySelected : undefined;
  return (
    <CJoliSection data-testid="matches">
      {!modeCast && hasMyTeam && (
        <CJoliTabs
          tabs={[
            { id: "all", label: t("match.all", "All matches") },
            { id: "mine", label: `⭐ ${t("match.mine", "My team")}` },
          ]}
          active={onlyMine ? "mine" : "all"}
          onSelect={(id) => setOnlyMine(id == "mine")}
        />
      )}
      {!modeCast && keys.length > 0 && (
        <CJoliTabs
          tabs={keys.map((key) => ({
            id: key,
            label: upperFirstLetter(dayjs(key).format("ddd D MMM")),
          }))}
          active={daySelected}
          onSelect={selectDay}
        />
      )}
      <CJoliCard>
        <Loading ready={!!matches}>
          {!modeCast && (
            <div className="p-2 text-base text-black">
              {day ? renderDay(day) : t("match.none", "No match")}
            </div>
          )}
          {modeCast &&
            keys.map((key) => (
              <div key={key}>
                <div
                  className={`bg-team-secondary p-4 font-semibold text-team-secondary-foreground ${classNamesCast.table ?? "text-base"}`}
                >
                  {upperFirstLetter(dayjs(key).format("dddd LL"))}
                </div>
                <div className="p-2 text-base text-black">{renderDay(key)}</div>
              </div>
            ))}
        </Loading>
      </CJoliCard>
    </CJoliSection>
  );
};

export const MatchesStackMemo = memo(MatchesStack);
export default MatchesStack;
