import type { GameRules } from './GameRules';

export type SessionStatus = 'LOBBY' | 'COUNTDOWN' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ABORTED';

export interface Participant {
  id: string;
  name: string;
  isHost: boolean;
  isReady: boolean;
  joinedAt: number;
}

export interface SessionMetadata {
  sessionId: string;
  hostId: string;
  rules: GameRules;
  status: SessionStatus;
  createdAt: number;
  startedAt: number | null;
  endedAt: number | null;
  endReason: string | null;
}

export class GameSession {
  private readonly sessionId: string;
  private readonly hostId: string;
  private readonly rules: GameRules;
  private readonly createdAt: number;

  private status: SessionStatus = 'LOBBY';
  private startedAt: number | null = null;
  private endedAt: number | null = null;
  private endReason: string | null = null;

  private readonly participants: Map<string, Participant> = new Map();

  constructor(sessionId: string, hostId: string, rules: GameRules, createdAt: number = Date.now()) {
    this.sessionId = sessionId;
    this.hostId = hostId;
    this.rules = rules;
    this.createdAt = createdAt;
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public getHostId(): string {
    return this.hostId;
  }

  public getStatus(): SessionStatus {
    return this.status;
  }

  public getRules(): GameRules {
    return this.rules;
  }

  public getMetadata(): SessionMetadata {
    return {
      sessionId: this.sessionId,
      hostId: this.hostId,
      rules: this.rules,
      status: this.status,
      createdAt: this.createdAt,
      startedAt: this.startedAt,
      endedAt: this.endedAt,
      endReason: this.endReason,
    };
  }

  public addParticipant(id: string, name: string): boolean {
    if (this.status !== 'LOBBY') {
      return false;
    }

    if (this.participants.size >= this.rules.maxPlayers) {
      return false;
    }

    if (this.participants.has(id)) {
      return false;
    }

    const isHost = id === this.hostId;
    this.participants.set(id, {
      id,
      name,
      isHost,
      isReady: isHost, // Host is ready by default
      joinedAt: Date.now(),
    });

    return true;
  }

  public removeParticipant(id: string): boolean {
    return this.participants.delete(id);
  }

  public setParticipantReady(id: string, isReady: boolean): boolean {
    const participant = this.participants.get(id);
    if (!participant || this.status !== 'LOBBY') {
      return false;
    }

    participant.isReady = isReady;
    return true;
  }

  public getParticipant(id: string): Participant | undefined {
    return this.participants.get(id);
  }

  public getParticipants(): Participant[] {
    return Array.from(this.participants.values());
  }

  public getParticipantCount(): number {
    return this.participants.size;
  }

  public canStartCountdown(requesterId: string): boolean {
    if (this.status !== 'LOBBY') return false;
    if (requesterId !== this.hostId) return false;
    if (this.participants.size < this.rules.minPlayers) return false;

    // All participants must be ready
    for (const participant of this.participants.values()) {
      if (!participant.isReady) return false;
    }

    return true;
  }

  public transitionToCountdown(requesterId: string): boolean {
    if (!this.canStartCountdown(requesterId)) {
      return false;
    }
    this.status = 'COUNTDOWN';
    return true;
  }

  public transitionToActive(): boolean {
    if (this.status !== 'COUNTDOWN') {
      return false;
    }
    this.status = 'ACTIVE';
    this.startedAt = Date.now();
    return true;
  }

  public pause(): boolean {
    if (this.status !== 'ACTIVE') {
      return false;
    }
    this.status = 'PAUSED';
    return true;
  }

  public resume(): boolean {
    if (this.status !== 'PAUSED') {
      return false;
    }
    this.status = 'ACTIVE';
    return true;
  }

  public end(reason: 'TIMER_EXPIRED' | 'HOST_TERMINATED' | 'ABORTED'): boolean {
    if (this.status === 'COMPLETED' || this.status === 'ABORTED') {
      return false;
    }

    this.status = reason === 'ABORTED' ? 'ABORTED' : 'COMPLETED';
    this.endedAt = Date.now();
    this.endReason = reason;
    return true;
  }
}
