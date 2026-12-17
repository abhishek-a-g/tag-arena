import {
  type GameEvent,
  type GameEventInput,
  type TagScoredEvent,
  type TagMissedEvent,
  type TargetType,
  createEventId,
} from './GameEvent';
import { type GameRules, validateGameRules } from './GameRules';
import { GameSession, type SessionStatus, type Participant } from './GameSession';
import { GameTimer } from './GameTimer';
import { ScoringEngine, type LeaderboardEntry, type PlayerScoreState } from './Scoring';

export type GameEventListener = (event: GameEvent) => void;

export interface EngineSnapshot {
  sessionId: string;
  hostId: string;
  status: SessionStatus;
  countdownRemaining: number;
  matchRemaining: number;
  matchElapsed: number;
  participants: Participant[];
  scores: PlayerScoreState[];
  leaderboard: LeaderboardEntry[];
  totalEventsProcessed: number;
}

export class GameEngine {
  private readonly session: GameSession;
  private readonly timer: GameTimer;
  private readonly scoring: ScoringEngine;
  private readonly rules: GameRules;

  private readonly processedEventIds: Set<string> = new Set();
  private readonly eventLog: GameEvent[] = [];
  private readonly listeners: Set<GameEventListener> = new Set();

  private sequenceNumber: number = 0;

  constructor(
    sessionId: string,
    hostId: string,
    customRules: Partial<GameRules> = {},
    useRealTimeTimer: boolean = false
  ) {
    this.rules = validateGameRules(customRules);
    this.session = new GameSession(sessionId, hostId, this.rules);
    this.scoring = new ScoringEngine(this.rules);

    this.timer = new GameTimer(this.rules.countdownSeconds, this.rules.durationSeconds, {
      onCountdownTick: (remaining: number) => {
        if (remaining === 0) {
          this.session.transitionToActive();
          this.dispatchInternalEvent({
            type: 'STATE_CHANGED',
            previousState: 'COUNTDOWN',
            newState: 'ACTIVE',
          });
        }
      },
      onExpired: () => {
        this.endSession('TIMER_EXPIRED');
      },
    });

    if (useRealTimeTimer) {
      this.timer.startRealTimeInterval();
    }
  }

  public getSession(): GameSession {
    return this.session;
  }

  public getRules(): GameRules {
    return this.rules;
  }

  public getTimer(): GameTimer {
    return this.timer;
  }

  public getScoring(): ScoringEngine {
    return this.scoring;
  }

  public subscribe(listener: GameEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public addPlayer(playerId: string, playerName: string): boolean {
    const success = this.session.addParticipant(playerId, playerName);
    if (success) {
      this.scoring.registerPlayer(playerId);
      this.dispatchInternalEvent({
        type: 'PLAYER_JOINED',
        playerId,
        playerName,
      });
    }
    return success;
  }

  public removePlayer(playerId: string): boolean {
    const success = this.session.removeParticipant(playerId);
    if (success) {
      this.scoring.removePlayer(playerId);
      this.dispatchInternalEvent({
        type: 'PLAYER_LEFT',
        playerId,
      });
    }
    return success;
  }

  public setPlayerReady(playerId: string, isReady: boolean): boolean {
    const success = this.session.setParticipantReady(playerId, isReady);
    if (success) {
      this.dispatchInternalEvent({
        type: 'PLAYER_READY',
        playerId,
        isReady,
      });
    }
    return success;
  }

  public startTournament(hostId: string): boolean {
    if (!this.session.transitionToCountdown(hostId)) {
      return false;
    }

    this.timer.startCountdown();
    this.dispatchInternalEvent({
      type: 'STATE_CHANGED',
      previousState: 'LOBBY',
      newState: 'COUNTDOWN',
    });

    return true;
  }

  public pauseTournament(): boolean {
    if (!this.session.pause()) {
      return false;
    }

    this.timer.pause();
    this.dispatchInternalEvent({
      type: 'STATE_CHANGED',
      previousState: 'ACTIVE',
      newState: 'PAUSED',
    });

    return true;
  }

  public resumeTournament(): boolean {
    if (!this.session.resume()) {
      return false;
    }

    this.timer.resume();
    this.dispatchInternalEvent({
      type: 'STATE_CHANGED',
      previousState: 'PAUSED',
      newState: 'ACTIVE',
    });

    return true;
  }

  public endSession(reason: 'TIMER_EXPIRED' | 'HOST_TERMINATED' | 'ABORTED'): boolean {
    const previousState = this.session.getStatus();
    if (!this.session.end(reason)) {
      return false;
    }

    this.timer.stop();
    this.dispatchInternalEvent({
      type: 'SESSION_ENDED',
      reason,
    });
    this.dispatchInternalEvent({
      type: 'STATE_CHANGED',
      previousState,
      newState: this.session.getStatus(),
    });

    return true;
  }

  /**
   * Primary entry point for ingesting game events with strict duplicate protection
   */
  public processEvent(event: GameEvent): boolean {
    // Duplicate check: Safe handling of repeated network or retransmitted packets
    if (this.processedEventIds.has(event.eventId)) {
      return false;
    }

    this.processedEventIds.add(event.eventId);
    this.eventLog.push(event);

    // Apply gameplay logic based on event type
    switch (event.type) {
      case 'TAG_SCORED': {
        if (this.session.getStatus() === 'ACTIVE') {
          this.scoring.recordTag(event.shooterId, event.targetType);
        }
        break;
      }
      case 'TAG_MISSED': {
        if (this.session.getStatus() === 'ACTIVE') {
          this.scoring.recordMiss(event.shooterId);
        }
        break;
      }
      case 'PLAYER_JOINED': {
        this.session.addParticipant(event.playerId, event.playerName);
        this.scoring.registerPlayer(event.playerId);
        break;
      }
      case 'PLAYER_LEFT': {
        this.session.removeParticipant(event.playerId);
        this.scoring.removePlayer(event.playerId);
        break;
      }
      case 'PLAYER_READY': {
        this.session.setParticipantReady(event.playerId, event.isReady);
        break;
      }
      case 'SESSION_ENDED': {
        this.session.end(event.reason);
        this.timer.stop();
        break;
      }
    }

    this.notifyListeners(event);
    return true;
  }

  /**
   * Helper to trigger a local tag hit, generating a deterministic TagScoredEvent
   */
  public fireTag(
    shooterId: string,
    targetId: string,
    targetType: TargetType = 'standard'
  ): boolean {
    if (this.session.getStatus() !== 'ACTIVE') {
      return false;
    }

    const basePoints =
      targetType === 'bonus'
        ? this.rules.pointsBonusTag
        : targetType === 'hazard'
          ? this.rules.penaltyHazardTag
          : this.rules.pointsStandardTag;

    this.sequenceNumber += 1;
    const event: TagScoredEvent = {
      eventId: createEventId('tag'),
      type: 'TAG_SCORED',
      timestamp: Date.now(),
      sequenceNumber: this.sequenceNumber,
      shooterId,
      targetId,
      targetType,
      basePoints,
    };

    return this.processEvent(event);
  }

  /**
   * Helper to trigger a blank shot miss, generating a deterministic TagMissedEvent
   */
  public fireMiss(shooterId: string): boolean {
    if (this.session.getStatus() !== 'ACTIVE') {
      return false;
    }

    this.sequenceNumber += 1;
    const event: TagMissedEvent = {
      eventId: createEventId('miss'),
      type: 'TAG_MISSED',
      timestamp: Date.now(),
      sequenceNumber: this.sequenceNumber,
      shooterId,
    };

    return this.processEvent(event);
  }

  public getSnapshot(): EngineSnapshot {
    return {
      sessionId: this.session.getSessionId(),
      hostId: this.session.getHostId(),
      status: this.session.getStatus(),
      countdownRemaining: this.timer.getCountdownRemaining(),
      matchRemaining: this.timer.getMatchRemaining(),
      matchElapsed: this.timer.getMatchElapsed(),
      participants: this.session.getParticipants(),
      scores: this.scoring.getAllScores(),
      leaderboard: this.scoring.getLeaderboard(),
      totalEventsProcessed: this.processedEventIds.size,
    };
  }

  public getEventLog(): readonly GameEvent[] {
    return this.eventLog;
  }

  private dispatchInternalEvent(input: GameEventInput): void {
    this.sequenceNumber += 1;
    const event = {
      ...input,
      eventId: createEventId('sys'),
      timestamp: Date.now(),
      sequenceNumber: this.sequenceNumber,
    } as GameEvent;

    this.processedEventIds.add(event.eventId);
    this.eventLog.push(event);
    this.notifyListeners(event);
  }

  private notifyListeners(event: GameEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}
