import { GameHistoryRepository } from '../src/database/GameHistoryRepository';
import { migration001 } from '../src/database/migrations/001_initial_schema';
import type { AppDatabase } from '../src/database/Database';
import type { GameHistoryRecord, CreateGameHistoryInput } from '../src/database/types';
import type { SQLiteDatabase } from 'expo-sqlite';

class MockSQLiteDatabase {
  private records: Map<string, GameHistoryRecord> = new Map();
  public executedQueries: string[] = [];

  public async execAsync(sql: string): Promise<void> {
    this.executedQueries.push(sql);
  }

  public async runAsync(
    sql: string,
    ...params: any[]
  ): Promise<{ changes: number; lastInsertRowId: number }> {
    this.executedQueries.push(sql);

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

    if (sql.startsWith('DELETE FROM game_history WHERE id = ?')) {
      const id = params[0];
      const deleted = this.records.delete(id);
      return { changes: deleted ? 1 : 0, lastInsertRowId: 0 };
    }

    if (sql.startsWith('DELETE FROM game_history;')) {
      const count = this.records.size;
      this.records.clear();
      return { changes: count, lastInsertRowId: 0 };
    }

    return { changes: 1, lastInsertRowId: 1 };
  }

  public async getAllAsync<T>(sql: string, ...params: any[]): Promise<T[]> {
    this.executedQueries.push(sql);

    if (sql.includes('FROM game_history')) {
      let all = Array.from(this.records.values()).sort((a, b) => b.createdAt - a.createdAt);

      if (sql.includes('WHERE result = ?')) {
        const filterResult = params[0];
        all = all.filter(r => r.result === filterResult);
      }

      return all as unknown as T[];
    }

    return [] as T[];
  }

  public async getFirstAsync<T>(sql: string, ...params: any[]): Promise<T | null> {
    this.executedQueries.push(sql);

    if (sql.includes('FROM game_history WHERE id = ?')) {
      const id = params[0];
      const found = this.records.get(id);
      return (found ? found : null) as unknown as T;
    }

    return null;
  }
}

describe('SQLite Persistence & GameHistoryRepository', () => {
  let mockDb: MockSQLiteDatabase;
  let mockAppDb: AppDatabase;
  let repository: GameHistoryRepository;

  beforeEach(() => {
    mockDb = new MockSQLiteDatabase();
    mockAppDb = {
      getDatabase: jest.fn().mockResolvedValue(mockDb as unknown as SQLiteDatabase),
    } as unknown as AppDatabase;

    repository = new GameHistoryRepository(mockAppDb);
  });

  describe('Migrations', () => {
    it('executes 001_initial_schema up and creates table and indexes', async () => {
      await migration001.up(mockDb as unknown as SQLiteDatabase);
      const query = mockDb.executedQueries[0];

      expect(query).toContain('CREATE TABLE IF NOT EXISTS game_history');
      expect(query).toContain('tournamentId TEXT NOT NULL');
      expect(query).toContain('CREATE INDEX IF NOT EXISTS idx_game_history_tournament_id');
      expect(query).toContain('CREATE INDEX IF NOT EXISTS idx_game_history_created_at');
    });
  });

  describe('CRUD Operations', () => {
    const sampleRecord: CreateGameHistoryInput = {
      id: 'match-101',
      tournamentId: 'tourney-alpha',
      playerId: 'player-local',
      playerNickname: 'LaserStriker',
      startedAt: 1700000000000,
      endedAt: 1700000060000,
      duration: 60,
      score: 850,
      successfulTags: 7,
      attemptedTags: 9,
      accuracy: 78,
      result: 'VICTORY',
    };

    it('creates and persists a game history record with default createdAt', async () => {
      const created = await repository.createGameHistory(sampleRecord);

      expect(created.id).toBe('match-101');
      expect(created.score).toBe(850);
      expect(created.result).toBe('VICTORY');
      expect(created.createdAt).toBeDefined();

      const fetched = await repository.getGameHistoryById('match-101');
      expect(fetched).not.toBeNull();
      expect(fetched?.score).toBe(850);
      expect(fetched?.playerNickname).toBe('LaserStriker');
    });

    it('retrieves records sorted by date and filters by result', async () => {
      await repository.createGameHistory({ ...sampleRecord, id: 'm-1', result: 'VICTORY' });
      await repository.createGameHistory({ ...sampleRecord, id: 'm-2', result: 'DEFEAT' });
      await repository.createGameHistory({ ...sampleRecord, id: 'm-3', result: 'VICTORY' });

      const all = await repository.getGameHistory();
      expect(all.length).toBe(3);

      const victories = await repository.getGameHistory({ result: 'VICTORY' });
      expect(victories.length).toBe(2);
      expect(victories.every(v => v.result === 'VICTORY')).toBe(true);

      const defeats = await repository.getGameHistory({ result: 'DEFEAT' });
      expect(defeats.length).toBe(1);
      expect(defeats[0].id).toBe('m-2');
    });

    it('deletes an individual record by id', async () => {
      await repository.createGameHistory(sampleRecord);
      expect(await repository.getGameHistoryById('match-101')).not.toBeNull();

      const deleted = await repository.deleteGameHistory('match-101');
      expect(deleted).toBe(true);
      expect(await repository.getGameHistoryById('match-101')).toBeNull();
    });

    it('clears all game history records', async () => {
      await repository.createGameHistory({ ...sampleRecord, id: 'm-1' });
      await repository.createGameHistory({ ...sampleRecord, id: 'm-2' });

      expect((await repository.getGameHistory()).length).toBe(2);

      const cleared = await repository.deleteAllGameHistory();
      expect(cleared).toBe(true);
      expect((await repository.getGameHistory()).length).toBe(0);
    });
  });

  describe('Career Statistics', () => {
    it('returns zeroes when no matches exist', async () => {
      const stats = await repository.getCareerStatistics();
      expect(stats.totalMatches).toBe(0);
      expect(stats.victories).toBe(0);
      expect(stats.winRate).toBe(0);
      expect(stats.highScore).toBe(0);
    });

    it('computes correct win rate, total tags, high score, and average accuracy', async () => {
      await repository.createGameHistory({
        id: 'm-1',
        tournamentId: 't-1',
        playerId: 'p-1',
        playerNickname: 'LaserStriker',
        startedAt: 1000,
        endedAt: 2000,
        duration: 60,
        score: 1000,
        successfulTags: 10,
        attemptedTags: 10,
        accuracy: 100,
        result: 'VICTORY',
      });

      await repository.createGameHistory({
        id: 'm-2',
        tournamentId: 't-1',
        playerId: 'p-1',
        playerNickname: 'LaserStriker',
        startedAt: 3000,
        endedAt: 4000,
        duration: 60,
        score: 500,
        successfulTags: 5,
        attemptedTags: 10,
        accuracy: 50,
        result: 'DEFEAT',
      });

      const stats = await repository.getCareerStatistics();
      expect(stats.totalMatches).toBe(2);
      expect(stats.victories).toBe(1);
      expect(stats.defeats).toBe(1);
      expect(stats.winRate).toBe(50);
      expect(stats.highScore).toBe(1000);
      expect(stats.totalTags).toBe(15);
      expect(stats.averageAccuracy).toBe(75);
    });
  });

  describe('Error Handling', () => {
    it('wraps database exceptions with descriptive error message', async () => {
      const errorDb = {
        getDatabase: jest.fn().mockRejectedValue(new Error('Disk I/O error')),
      } as unknown as AppDatabase;

      const failingRepo = new GameHistoryRepository(errorDb);

      await expect(
        failingRepo.createGameHistory({
          id: 'err-1',
          tournamentId: 't-1',
          playerId: 'p-1',
          playerNickname: 'Test',
          startedAt: 1,
          endedAt: 2,
          duration: 10,
          score: 100,
          successfulTags: 1,
          attemptedTags: 1,
          accuracy: 100,
          result: 'VICTORY',
        })
      ).rejects.toThrow('Failed to persist game history record');

      await expect(failingRepo.getGameHistory()).rejects.toThrow(
        'Failed to retrieve game history records'
      );
    });
  });
});
