import { EventPhase, Match } from "../../../models";

export const friendlyToMatch = (event: EventPhase, phaseId: number) => {
  const { scoreA, scoreB, done } = event.datas
    ? JSON.parse(event.datas)
    : { scoreA: 0, scoreB: 0, done: false };
  return {
    isEvent: true,
    event,
    id: event.id,
    time: event.time,
    done,
    positionIdA: event.positionIds[0],
    positionIdB: event.positionIds[1],
    squadId: 0,
    phaseId,
    scoreA,
    scoreB,
  } as Match;
};
