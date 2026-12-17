export type TargetType = 'standard' | 'bonus' | 'hazard';

export type GameEventType =
  | 'TAG_SCORED'
  | 'TAG_MISSED'
  | 'PLAYER_JOINED'
  | 'PLAYER_LEFT'
  | 'PLAYER_READY'
  | 'STATE_CHANGED'
  | 'SESSION_ENDED';

export interface BaseGameEvent {
  eventId: string;
  type: GameEventType;
  timestamp: number;
  sequenceNumber: number;
}

export interface TagScoredEvent extends BaseGameEvent {
  type: 'TAG_SCORED';
  shooterId: string;
  targetId: string;
  targetType: TargetType;
  basePoints: number;
}

export interface TagMissedEvent extends BaseGameEvent {
  type: 'TAG_MISSED';
  shooterId: string;
}

export interface PlayerJoinedEvent extends BaseGameEvent {
  type: 'PLAYER_JOINED';
  playerId: string;
  playerName: string;
}

export interface PlayerLeftEvent extends BaseGameEvent {
  type: 'PLAYER_LEFT';
  playerId: string;
}

export interface PlayerReadyEvent extends BaseGameEvent {
  type: 'PLAYER_READY';
  playerId: string;
  isReady: boolean;
}

export interface StateChangedEvent extends BaseGameEvent {
  type: 'STATE_CHANGED';
  previousState: string;
  newState: string;
}

export interface SessionEndedEvent extends BaseGameEvent {
  type: 'SESSION_ENDED';
  reason: 'TIMER_EXPIRED' | 'HOST_TERMINATED' | 'ABORTED';
}

export type GameEvent =
  | TagScoredEvent
  | TagMissedEvent
  | PlayerJoinedEvent
  | PlayerLeftEvent
  | PlayerReadyEvent
  | StateChangedEvent
  | SessionEndedEvent;

export type GameEventInput = {
  [K in GameEvent['type']]: Omit<
    Extract<GameEvent, { type: K }>,
    'eventId' | 'timestamp' | 'sequenceNumber'
  >;
}[GameEvent['type']];

let sequenceCounter = 0;

export function resetSequenceCounter(): void {
  sequenceCounter = 0;
}

export function createEventId(prefix: string = 'evt'): string {
  sequenceCounter += 1;
  return `${prefix}-${Date.now()}-${sequenceCounter}-${Math.random().toString(36).substring(2, 7)}`;
}
