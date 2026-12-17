import { GameEngine, type EngineSnapshot } from '../game/GameEngine';
import { type GameRules, DEFAULT_GAME_RULES } from '../game/GameRules';
import type { TargetType } from '../game/GameEvent';
import { GameHistoryRepository } from '../database/GameHistoryRepository';
import { BluetoothProtocol } from './BluetoothProtocol';
import {
  BLE_CONSTRAINTS,
  ANTI_CHEAT_RULES,
  type BleRole,
  type PlayerRegistrationPayload,
  type RegistrationResponsePayload,
  type BleTagEventPayload,
  type BleScoreUpdatePayload,
  type TournamentStartPayload,
  type TournamentCompletedPayload,
} from './BluetoothTypes';

export interface TournamentParticipant {
  playerId: string;
  nickname: string;
  isHost: boolean;
  isReady: boolean;
  connectedAt: number;
  lastHeartbeat: number;
}

export type TournamentStateListener = (snapshot: EngineSnapshot) => void;
export type ScoreBroadcastListener = (payload: BleScoreUpdatePayload) => void;

export class TournamentController {
  private readonly role: BleRole;
  private readonly localPlayerId: string;
  private readonly localNickname: string;
  private readonly sessionId: string;

  // Authoritative host engine (only initialized on Host)
  private readonly hostEngine: GameEngine | null = null;
  private readonly historyRepo: GameHistoryRepository;

  // Anti-cheat tracking on Host
  private readonly lastShotTimestamps: Map<string, number> = new Map();
  private readonly lastSequenceNumbers: Map<string, number> = new Map();
  private readonly seenEventIds: Set<string> = new Set();

  // Participant management
  private readonly participants: Map<string, TournamentParticipant> = new Map();
  private localSequenceNumber = 0;

  // Observers
  private readonly stateListeners: Set<TournamentStateListener> = new Set();
  private readonly scoreListeners: Set<ScoreBroadcastListener> = new Set();

  // Outgoing broadcast sink (for BLE or testing)
  private broadcastSink: ((packetType: string, base64Payload: string) => void) | null = null;

  constructor(
    role: BleRole,
    localPlayerId: string,
    localNickname: string,
    sessionId: string = `arena-tourney-${Date.now()}`,
    customRules: Partial<GameRules> = {},
    historyRepo: GameHistoryRepository = new GameHistoryRepository()
  ) {
    this.role = role;
    this.localPlayerId = localPlayerId;
    this.localNickname = localNickname;
    this.sessionId = sessionId;
    this.historyRepo = historyRepo;

    if (this.role === 'HOST') {
      this.hostEngine = new GameEngine(this.sessionId, this.localPlayerId, {
        ...DEFAULT_GAME_RULES,
        ...customRules,
        maxPlayers: Math.min(BLE_CONSTRAINTS.MAX_TOURNAMENT_PLAYERS, customRules.maxPlayers || 4),
      });

      // Register host in engine & local roster
      this.hostEngine.addPlayer(this.localPlayerId, this.localNickname);
      this.participants.set(this.localPlayerId, {
        playerId: this.localPlayerId,
        nickname: this.localNickname,
        isHost: true,
        isReady: true,
        connectedAt: Date.now(),
        lastHeartbeat: Date.now(),
      });

      // Subscribe to host engine state updates
      this.hostEngine.subscribe(() => {
        this.notifyStateListeners();
      });
    }
  }

  public getRole(): BleRole {
    return this.role;
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public getHostEngine(): GameEngine | null {
    return this.hostEngine;
  }

  public getParticipants(): TournamentParticipant[] {
    return Array.from(this.participants.values());
  }

  public setBroadcastSink(sink: (packetType: string, base64Payload: string) => void): void {
    this.broadcastSink = sink;
  }

  public subscribeState(listener: TournamentStateListener): () => void {
    this.stateListeners.add(listener);
    if (this.hostEngine) {
      listener(this.hostEngine.getSnapshot());
    }
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public subscribeScores(listener: ScoreBroadcastListener): () => void {
    this.scoreListeners.add(listener);
    return () => {
      this.scoreListeners.delete(listener);
    };
  }

  // =========================================================================
  // HOST OPERATIONS
  // =========================================================================

  /**
   * Host: Handles an incoming client registration request with duplicate and capacity guards
   */
  public handleClientRegistration(
    registration: PlayerRegistrationPayload
  ): RegistrationResponsePayload {
    if (this.role !== 'HOST' || !this.hostEngine) {
      return {
        success: false,
        assignedSlot: -1,
        sessionId: this.sessionId,
        totalPlayers: this.participants.size,
        error: 'Only the authoritative host can process player registrations.',
      };
    }

    const validated = BluetoothProtocol.validateRegistration(registration);

    // Reconnection check: if already registered, resume their connection without resetting scores
    const existingParticipant = this.participants.get(validated.playerId);
    if (existingParticipant) {
      existingParticipant.lastHeartbeat = Date.now();
      return {
        success: true,
        assignedSlot: Array.from(this.participants.keys()).indexOf(validated.playerId) + 1,
        sessionId: this.sessionId,
        totalPlayers: this.participants.size,
      };
    }

    // Capacity limit check (strictly max 4 players)
    if (this.participants.size >= BLE_CONSTRAINTS.MAX_TOURNAMENT_PLAYERS) {
      return {
        success: false,
        assignedSlot: -1,
        sessionId: this.sessionId,
        totalPlayers: this.participants.size,
        error: `Tournament is full (maximum ${BLE_CONSTRAINTS.MAX_TOURNAMENT_PLAYERS} players allowed).`,
      };
    }

    // Register in authoritative game engine
    const added = this.hostEngine.addPlayer(validated.playerId, validated.nickname);
    if (!added) {
      return {
        success: false,
        assignedSlot: -1,
        sessionId: this.sessionId,
        totalPlayers: this.participants.size,
        error: 'Failed to add player to tournament engine.',
      };
    }

    this.participants.set(validated.playerId, {
      playerId: validated.playerId,
      nickname: validated.nickname,
      isHost: false,
      isReady: false,
      connectedAt: Date.now(),
      lastHeartbeat: Date.now(),
    });

    this.notifyStateListeners();

    return {
      success: true,
      assignedSlot: this.participants.size,
      sessionId: this.sessionId,
      totalPlayers: this.participants.size,
    };
  }

  /**
   * Host: Handles participant disconnecting or leaving
   */
  public handleParticipantLeft(playerId: string): boolean {
    if (this.role !== 'HOST' || !this.hostEngine) return false;

    this.participants.delete(playerId);
    this.lastShotTimestamps.delete(playerId);
    this.lastSequenceNumbers.delete(playerId);
    this.hostEngine.removePlayer(playerId);

    this.notifyStateListeners();
    return true;
  }

  /**
   * Host: Sets a participant's readiness
   */
  public handleParticipantReady(playerId: string, isReady: boolean): boolean {
    if (this.role !== 'HOST' || !this.hostEngine) return false;

    const participant = this.participants.get(playerId);
    if (!participant) return false;

    participant.isReady = isReady;
    this.hostEngine.setPlayerReady(playerId, isReady);
    this.notifyStateListeners();
    return true;
  }

  /**
   * Host: Initiates countdown and tournament start
   */
  public startTournament(): boolean {
    if (this.role !== 'HOST' || !this.hostEngine) return false;

    const started = this.hostEngine.startTournament(this.localPlayerId);
    if (started) {
      // Broadcast tournament start packet to all connected clients
      const startPayload: TournamentStartPayload = {
        sessionId: this.sessionId,
        startedAt: Date.now(),
        durationSeconds: this.hostEngine.getRules().durationSeconds,
        participants: Array.from(this.participants.values()).map(p => ({
          playerId: p.playerId,
          nickname: p.nickname,
        })),
      };

      const base64 = BluetoothProtocol.serializePacket('TOURNAMENT_START', startPayload);
      this.broadcastSink?.('TOURNAMENT_START', base64);
    }
    return started;
  }

  /**
   * Host: Ingests, verifies anti-cheat, and processes an incoming client combat event
   */
  public handleIncomingCombatEvent(
    rawPayload: BleTagEventPayload,
    eventSessionId: string
  ): { accepted: boolean; reason?: string } {
    if (this.role !== 'HOST' || !this.hostEngine) {
      return { accepted: false, reason: 'Non-host cannot process combat events.' };
    }

    // 1. Session Validation
    if (eventSessionId !== this.sessionId) {
      return { accepted: false, reason: 'Session ID mismatch.' };
    }

    // 2. Duplicate Event Protection
    if (this.seenEventIds.has(rawPayload.eventId)) {
      return { accepted: false, reason: 'Duplicate event ID dropped.' };
    }

    // 3. Registered Participant Authorization
    const participant = this.participants.get(rawPayload.shooterId);
    if (!participant) {
      return { accepted: false, reason: 'Shooter is not a registered participant.' };
    }

    // 4. Message Ordering: Sequence number validation
    const lastSeq = this.lastSequenceNumbers.get(rawPayload.shooterId) ?? 0;
    if (rawPayload.sequenceNumber <= lastSeq) {
      return { accepted: false, reason: 'Out of order sequence number.' };
    }

    // 5. Anti-Cheat: Rate-limiting verification (minimum interval between shots)
    const now = Date.now();
    const lastShot = this.lastShotTimestamps.get(rawPayload.shooterId) ?? 0;
    const elapsedSinceLast = rawPayload.timestamp - lastShot;

    if (lastShot > 0 && elapsedSinceLast < ANTI_CHEAT_RULES.MIN_FIRE_INTERVAL_MS) {
      return {
        accepted: false,
        reason: `Anti-cheat: Rate limit violation (${elapsedSinceLast}ms < ${ANTI_CHEAT_RULES.MIN_FIRE_INTERVAL_MS}ms).`,
      };
    }

    // 6. Anti-Cheat: Timestamp sanity & drift
    const drift = Math.abs(now - rawPayload.timestamp);
    if (drift > ANTI_CHEAT_RULES.MAX_CLOCK_SKEW_MS) {
      return { accepted: false, reason: 'Anti-cheat: Excessive clock drift.' };
    }

    // Validation passed: Record event as seen and apply to authoritative engine
    this.seenEventIds.add(rawPayload.eventId);
    this.lastShotTimestamps.set(rawPayload.shooterId, rawPayload.timestamp);
    this.lastSequenceNumbers.set(rawPayload.shooterId, rawPayload.sequenceNumber);

    const basePoints =
      rawPayload.targetType === 'bonus' ? 250 : rawPayload.targetType === 'hazard' ? -50 : 100;

    this.hostEngine.processEvent({
      eventId: rawPayload.eventId,
      type: 'TAG_SCORED',
      timestamp: rawPayload.timestamp,
      sequenceNumber: rawPayload.sequenceNumber,
      shooterId: rawPayload.shooterId,
      targetId: rawPayload.targetId,
      targetType: rawPayload.targetType,
      basePoints,
    });

    // Broadcast updated scores to all players
    this.broadcastScoreUpdates();

    return { accepted: true };
  }

  /**
   * Host: Broadcasts current leaderboard and score updates
   */
  public broadcastScoreUpdates(): void {
    if (this.role !== 'HOST' || !this.hostEngine) return;

    const snapshot = this.hostEngine.getSnapshot();
    const payload: BleScoreUpdatePayload = {
      sessionId: this.sessionId,
      sequenceNumber: this.hostEngine.getEventLog().length,
      timestamp: Date.now(),
      scores: snapshot.leaderboard.map(l => {
        const p = this.participants.get(l.playerId);
        return {
          playerId: l.playerId,
          nickname: p ? p.nickname : l.playerId,
          score: l.score,
          tagsHit: l.tagsHit,
          accuracy: l.accuracy,
          rank: l.rank,
        };
      }),
    };

    const base64 = BluetoothProtocol.serializePacket('SCORE_UPDATE', payload);
    this.broadcastSink?.('SCORE_UPDATE', base64);

    for (const listener of this.scoreListeners) {
      listener(payload);
    }
  }

  /**
   * Host: Finalizes match, broadcasts results, and saves Host game history to SQLite
   */
  public async finalizeTournament(): Promise<TournamentCompletedPayload | null> {
    if (this.role !== 'HOST' || !this.hostEngine) return null;

    this.hostEngine.endSession('HOST_TERMINATED');
    const snapshot = this.hostEngine.getSnapshot();
    const topWinner = snapshot.leaderboard[0];

    const completedPayload: TournamentCompletedPayload = {
      sessionId: this.sessionId,
      endedAt: Date.now(),
      winnerId: topWinner ? topWinner.playerId : this.localPlayerId,
      winnerNickname: topWinner
        ? (this.participants.get(topWinner.playerId)?.nickname ?? 'Unknown')
        : this.localNickname,
      finalScores: snapshot.leaderboard.map(l => ({
        playerId: l.playerId,
        nickname: this.participants.get(l.playerId)?.nickname ?? l.playerId,
        score: l.score,
        tagsHit: l.tagsHit,
        accuracy: l.accuracy,
        rank: l.rank,
      })),
    };

    // Broadcast tournament completed packet
    const base64 = BluetoothProtocol.serializePacket('TOURNAMENT_COMPLETED', completedPayload);
    this.broadcastSink?.('TOURNAMENT_COMPLETED', base64);

    // Save Host's own match history to local SQLite database
    const hostScore = snapshot.scores.find(s => s.playerId === this.localPlayerId);
    await this.persistLocalMatchHistory({
      score: hostScore?.score ?? 0,
      tagsHit: hostScore?.tagsHit ?? 0,
      tagsMissed: hostScore?.tagsMissed ?? 0,
      accuracy: hostScore?.accuracy ?? 100,
      outcome: topWinner?.playerId === this.localPlayerId ? 'VICTORY' : 'DEFEAT',
      durationSeconds: snapshot.matchElapsed,
    });

    return completedPayload;
  }

  // =========================================================================
  // CLIENT OPERATIONS
  // =========================================================================

  /**
   * Client: Creates and sends a combat tag event to the host
   */
  public createClientCombatEvent(
    targetId: string,
    targetType: TargetType = 'standard'
  ): BleTagEventPayload {
    this.localSequenceNumber += 1;
    return {
      eventId: `clt-tag-${Date.now()}-${this.localSequenceNumber}`,
      sequenceNumber: this.localSequenceNumber,
      shooterId: this.localPlayerId,
      targetId,
      targetType,
      timestamp: Date.now(),
    };
  }

  /**
   * Client: Ingests score update from Host broadcast
   */
  public handleClientReceivedScoreUpdate(payload: BleScoreUpdatePayload): void {
    for (const listener of this.scoreListeners) {
      listener(payload);
    }
  }

  /**
   * Client: Ingests tournament completion broadcast and saves Client's match history to SQLite
   */
  public async handleClientTournamentCompleted(
    payload: TournamentCompletedPayload,
    durationSeconds: number
  ): Promise<void> {
    const myScore = payload.finalScores.find(s => s.playerId === this.localPlayerId);
    const isWinner = payload.winnerId === this.localPlayerId;

    await this.persistLocalMatchHistory({
      score: myScore?.score ?? 0,
      tagsHit: myScore?.tagsHit ?? 0,
      tagsMissed: 0,
      accuracy: myScore?.accuracy ?? 100,
      outcome: isWinner ? 'VICTORY' : 'DEFEAT',
      durationSeconds,
    });
  }

  // =========================================================================
  // PERSISTENCE HELPER
  // =========================================================================

  private async persistLocalMatchHistory(stats: {
    score: number;
    tagsHit: number;
    tagsMissed: number;
    accuracy: number;
    outcome: 'VICTORY' | 'DEFEAT' | 'DRAW';
    durationSeconds: number;
  }): Promise<void> {
    try {
      await this.historyRepo.createGameHistory({
        id: `${this.sessionId}-${this.localPlayerId}`,
        tournamentId: this.sessionId,
        playerId: this.localPlayerId,
        playerNickname: this.localNickname,
        startedAt: Date.now() - stats.durationSeconds * 1000,
        endedAt: Date.now(),
        duration: stats.durationSeconds,
        score: stats.score,
        successfulTags: stats.tagsHit,
        attemptedTags: stats.tagsHit + stats.tagsMissed,
        accuracy: stats.accuracy,
        result: stats.outcome,
      });
    } catch {
      // Storage fallback in offline/isolated environments
    }
  }

  private notifyStateListeners(): void {
    if (!this.hostEngine) return;
    const snapshot = this.hostEngine.getSnapshot();
    for (const listener of this.stateListeners) {
      listener(snapshot);
    }
  }
}
