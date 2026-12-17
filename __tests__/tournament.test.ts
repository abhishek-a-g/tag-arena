import { TournamentController } from '../src/bluetooth/TournamentController';
import { GameHistoryRepository } from '../src/database/GameHistoryRepository';
import type { AppDatabase } from '../src/database/Database';
import type { GameHistoryRecord } from '../src/database/types';
import type { SQLiteDatabase } from 'expo-sqlite';

class MockSQLiteForTournament {
  public records: Map<string, GameHistoryRecord> = new Map();

  public async runAsync(
    sql: string,
    ...params: any[]
  ): Promise<{ changes: number; lastInsertRowId: number }> {
    if (sql.startsWith('INSERT INTO game_history')) {
      const record: GameHistoryRecord = {
        id: params[0],
        tournamentId: params[1],
        playerId: params[2],
        playerNickname: params[3],
        startedAt: params[4],
        endedAt: params[5],
        duration: params[6],
        score: params[7],
        successfulTags: params[8],
        attemptedTags: params[9],
        accuracy: params[10],
        result: params[11],
        createdAt: params[12],
      };
      this.records.set(record.id, record);
      return { changes: 1, lastInsertRowId: 1 };
    }
    return { changes: 1, lastInsertRowId: 1 };
  }

  public async getAllAsync<T>(): Promise<T[]> {
    return Array.from(this.records.values()) as unknown as T[];
  }

  public async getFirstAsync<T>(_sql: string, ...params: any[]): Promise<T | null> {
    const id = params[0];
    const found = this.records.get(id);
    return (found ? found : null) as unknown as T;
  }
}

describe('Authoritative Tournament Controller & BLE GameEngine Integration', () => {
  let mockSqlite: MockSQLiteForTournament;
  let mockAppDb: AppDatabase;
  let historyRepo: GameHistoryRepository;

  beforeEach(() => {
    mockSqlite = new MockSQLiteForTournament();
    mockAppDb = {
      getDatabase: jest.fn().mockResolvedValue(mockSqlite as unknown as SQLiteDatabase),
    } as unknown as AppDatabase;
    historyRepo = new GameHistoryRepository(mockAppDb);
  });

  describe('Tournament Lifecycle & Participant Management', () => {
    it('initializes authoritative tournament on host and registers host participant', () => {
      const host = new TournamentController(
        'HOST',
        'host-p1',
        'HostStriker',
        'tourney-100',
        { durationSeconds: 60, minPlayers: 2 },
        historyRepo
      );

      expect(host.getRole()).toBe('HOST');
      expect(host.getSessionId()).toBe('tourney-100');
      expect(host.getHostEngine()).not.toBeNull();

      const participants = host.getParticipants();
      expect(participants.length).toBe(1);
      expect(participants[0].playerId).toBe('host-p1');
      expect(participants[0].isHost).toBe(true);
      expect(participants[0].isReady).toBe(true);
    });

    it('allows client to join tournament and rejects duplicate player IDs gracefully', () => {
      const host = new TournamentController(
        'HOST',
        'host-p1',
        'HostStriker',
        'tourney-100',
        { minPlayers: 2 },
        historyRepo
      );

      const reg = {
        playerId: 'client-p2',
        nickname: 'ViperPilot',
        appVersion: '1.0.0',
        timestamp: Date.now(),
      };

      // First join
      const res1 = host.handleClientRegistration(reg);
      expect(res1.success).toBe(true);
      expect(res1.totalPlayers).toBe(2);

      // Reconnection with same playerId resumes connection
      const res2 = host.handleClientRegistration(reg);
      expect(res2.success).toBe(true);
      expect(res2.totalPlayers).toBe(2); // Count does not inflate
    });

    it('strictly caps tournament at 4 players maximum', () => {
      const host = new TournamentController(
        'HOST',
        'host-p1',
        'HostStriker',
        'tourney-100',
        { minPlayers: 2 },
        historyRepo
      );

      // Add 3 clients (total 4 with host)
      host.handleClientRegistration({
        playerId: 'p2',
        nickname: 'N2',
        appVersion: '1.0',
        timestamp: 1,
      });
      host.handleClientRegistration({
        playerId: 'p3',
        nickname: 'N3',
        appVersion: '1.0',
        timestamp: 2,
      });
      host.handleClientRegistration({
        playerId: 'p4',
        nickname: 'N4',
        appVersion: '1.0',
        timestamp: 3,
      });
      expect(host.getParticipants().length).toBe(4);

      // 5th player must be rejected
      const rejected = host.handleClientRegistration({
        playerId: 'p5',
        nickname: 'N5',
        appVersion: '1.0',
        timestamp: 4,
      });
      expect(rejected.success).toBe(false);
      expect(rejected.error).toContain('Tournament is full');
    });

    it('requires all participants to confirm readiness before host can start tournament', () => {
      const host = new TournamentController(
        'HOST',
        'host-p1',
        'HostStriker',
        'tourney-100',
        { minPlayers: 2 },
        historyRepo
      );

      host.handleClientRegistration({
        playerId: 'client-p2',
        nickname: 'Viper',
        appVersion: '1.0',
        timestamp: 1,
      });

      // Cannot start while client is not ready
      expect(host.startTournament()).toBe(false);

      // Confirm readiness
      host.handleParticipantReady('client-p2', true);
      expect(host.startTournament()).toBe(true);
    });

    it('broadcasts TOURNAMENT_START packet on start', () => {
      const broadcasts: { type: string; payload: string }[] = [];
      const host = new TournamentController(
        'HOST',
        'host-p1',
        'HostStriker',
        'tourney-100',
        { minPlayers: 1 },
        historyRepo
      );

      host.setBroadcastSink((type, payload) => {
        broadcasts.push({ type, payload });
      });

      expect(host.startTournament()).toBe(true);
      expect(broadcasts.some(b => b.type === 'TOURNAMENT_START')).toBe(true);
    });
  });

  describe('Combat Event Validation, Anti-Cheat & Message Ordering', () => {
    let host: TournamentController;

    beforeEach(() => {
      host = new TournamentController(
        'HOST',
        'host-p1',
        'HostStriker',
        'tourney-100',
        { countdownSeconds: 0, durationSeconds: 60, minPlayers: 1 },
        historyRepo
      );
      host.handleClientRegistration({
        playerId: 'client-p2',
        nickname: 'ClientStriker',
        appVersion: '1.0',
        timestamp: 1,
      });
      host.handleParticipantReady('client-p2', true);
      host.startTournament();
    });

    it('accepts and scores valid combat events from registered clients', () => {
      const event = {
        eventId: 'evt-valid-1',
        sequenceNumber: 1,
        shooterId: 'client-p2',
        targetId: 't-bonus',
        targetType: 'bonus' as const,
        timestamp: Date.now(),
      };

      const result = host.handleIncomingCombatEvent(event, 'tourney-100');
      expect(result.accepted).toBe(true);

      const score = host.getHostEngine()?.getScoring().getPlayerScore('client-p2');
      expect(score?.score).toBe(250);
      expect(score?.tagsHit).toBe(1);
    });

    it('rejects events with mismatched session IDs', () => {
      const event = {
        eventId: 'evt-1',
        sequenceNumber: 1,
        shooterId: 'client-p2',
        targetId: 't-1',
        targetType: 'standard' as const,
        timestamp: Date.now(),
      };

      const result = host.handleIncomingCombatEvent(event, 'different-session');
      expect(result.accepted).toBe(false);
      expect(result.reason).toContain('Session ID mismatch');
    });

    it('rejects duplicate event IDs (idempotency guarantee)', () => {
      const event = {
        eventId: 'evt-dup-1',
        sequenceNumber: 1,
        shooterId: 'client-p2',
        targetId: 't-1',
        targetType: 'standard' as const,
        timestamp: Date.now(),
      };

      expect(host.handleIncomingCombatEvent(event, 'tourney-100').accepted).toBe(true);
      // Re-transmission of the exact same event
      const dupResult = host.handleIncomingCombatEvent(event, 'tourney-100');
      expect(dupResult.accepted).toBe(false);
      expect(dupResult.reason).toContain('Duplicate event ID');
    });

    it('rejects combat events from unregistered shooters', () => {
      const event = {
        eventId: 'evt-unreg-1',
        sequenceNumber: 1,
        shooterId: 'unknown-intruder',
        targetId: 't-1',
        targetType: 'standard' as const,
        timestamp: Date.now(),
      };

      const result = host.handleIncomingCombatEvent(event, 'tourney-100');
      expect(result.accepted).toBe(false);
      expect(result.reason).toContain('not a registered participant');
    });

    it('enforces anti-cheat fire rate limit (rejects shots < 200ms apart)', () => {
      const now = Date.now();
      const event1 = {
        eventId: 'evt-shot-1',
        sequenceNumber: 1,
        shooterId: 'client-p2',
        targetId: 't-1',
        targetType: 'standard' as const,
        timestamp: now,
      };

      expect(host.handleIncomingCombatEvent(event1, 'tourney-100').accepted).toBe(true);

      // Shot 2 sent only 50ms later (spam injection attempt)
      const event2 = {
        eventId: 'evt-shot-2',
        sequenceNumber: 2,
        shooterId: 'client-p2',
        targetId: 't-2',
        targetType: 'standard' as const,
        timestamp: now + 50,
      };

      const rateLimitResult = host.handleIncomingCombatEvent(event2, 'tourney-100');
      expect(rateLimitResult.accepted).toBe(false);
      expect(rateLimitResult.reason).toContain('Anti-cheat: Rate limit violation');
    });

    it('enforces message ordering (rejects sequence numbers <= last processed)', () => {
      const now = Date.now();
      const eventSeq2 = {
        eventId: 'evt-seq-2',
        sequenceNumber: 2,
        shooterId: 'client-p2',
        targetId: 't-1',
        targetType: 'standard' as const,
        timestamp: now,
      };

      expect(host.handleIncomingCombatEvent(eventSeq2, 'tourney-100').accepted).toBe(true);

      // Delayed packet arrives with sequence 1 (out of order)
      const eventSeq1 = {
        eventId: 'evt-seq-1',
        sequenceNumber: 1,
        shooterId: 'client-p2',
        targetId: 't-2',
        targetType: 'standard' as const,
        timestamp: now + 300,
      };

      const seqResult = host.handleIncomingCombatEvent(eventSeq1, 'tourney-100');
      expect(seqResult.accepted).toBe(false);
      expect(seqResult.reason).toContain('Out of order sequence number');
    });
  });

  describe('Leaderboard Broadcast & Local SQLite Persistence', () => {
    it('persists match history to SQLite when host finalizes tournament', async () => {
      const host = new TournamentController(
        'HOST',
        'host-p1',
        'HostStriker',
        'tourney-finalize',
        { countdownSeconds: 0, durationSeconds: 30, minPlayers: 1 },
        historyRepo
      );
      host.startTournament();

      // Host scores a tag
      host.handleIncomingCombatEvent(
        {
          eventId: 'host-shot-1',
          sequenceNumber: 1,
          shooterId: 'host-p1',
          targetId: 't-1',
          targetType: 'standard',
          timestamp: Date.now(),
        },
        'tourney-finalize'
      );

      const completed = await host.finalizeTournament();
      expect(completed).not.toBeNull();
      expect(completed?.winnerId).toBe('host-p1');

      // Verify SQLite record was persisted
      const records = await historyRepo.getGameHistory();
      expect(records.length).toBe(1);
      expect(records[0].playerId).toBe('host-p1');
      expect(records[0].score).toBe(100);
      expect(records[0].result).toBe('VICTORY');
    });

    it('persists client match history to SQLite when client receives tournament completion', async () => {
      const client = new TournamentController(
        'CLIENT',
        'client-p2',
        'ClientPilot',
        'tourney-finalize',
        {},
        historyRepo
      );

      await client.handleClientTournamentCompleted(
        {
          sessionId: 'tourney-finalize',
          endedAt: Date.now(),
          winnerId: 'host-p1',
          winnerNickname: 'HostStriker',
          finalScores: [
            {
              playerId: 'host-p1',
              nickname: 'HostStriker',
              score: 800,
              tagsHit: 6,
              accuracy: 80,
              rank: 1,
            },
            {
              playerId: 'client-p2',
              nickname: 'ClientPilot',
              score: 400,
              tagsHit: 3,
              accuracy: 60,
              rank: 2,
            },
          ],
        },
        60
      );

      // Verify Client persisted its own record with its own score
      const records = await historyRepo.getGameHistory();
      expect(records.length).toBe(1);
      expect(records[0].playerId).toBe('client-p2');
      expect(records[0].score).toBe(400);
      expect(records[0].result).toBe('DEFEAT');
    });
  });
});
