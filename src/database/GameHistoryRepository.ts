import { AppDatabase } from './Database';
import type {
  GameHistoryRecord,
  CreateGameHistoryInput,
  GameHistoryFilter,
  CareerStatistics,
} from './types';

export class GameHistoryRepository {
  private readonly appDb: AppDatabase;

  constructor(appDb: AppDatabase = AppDatabase.getInstance()) {
    this.appDb = appDb;
  }

  public async createGameHistory(entry: CreateGameHistoryInput): Promise<GameHistoryRecord> {
    try {
      const db = await this.appDb.getDatabase();
      const createdAt = entry.createdAt ?? Date.now();

      const record: GameHistoryRecord = {
        ...entry,
        createdAt,
      };

      await db.runAsync(
        `INSERT INTO game_history (
          id, tournamentId, playerId, playerNickname,
          startedAt, endedAt, duration, score,
          successfulTags, attemptedTags, accuracy,
          result, createdAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        record.id,
        record.tournamentId,
        record.playerId,
        record.playerNickname,
        record.startedAt,
        record.endedAt,
        record.duration,
        record.score,
        record.successfulTags,
        record.attemptedTags,
        record.accuracy,
        record.result,
        record.createdAt
      );

      return record;
    } catch (error) {
      throw new Error(
        `Failed to persist game history record [id: ${entry.id}]: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  public async getGameHistory(filter: GameHistoryFilter = {}): Promise<GameHistoryRecord[]> {
    try {
      const db = await this.appDb.getDatabase();

      let query = 'SELECT * FROM game_history';
      const params: (string | number)[] = [];

      if (filter.result) {
        query += ' WHERE result = ?';
        params.push(filter.result);
      }

      query += ' ORDER BY createdAt DESC';

      if (filter.limit && filter.limit > 0) {
        query += ' LIMIT ?';
        params.push(filter.limit);

        if (filter.offset && filter.offset > 0) {
          query += ' OFFSET ?';
          params.push(filter.offset);
        }
      }

      const rows = await db.getAllAsync<GameHistoryRecord>(query + ';', ...params);
      return rows;
    } catch (error) {
      throw new Error(
        `Failed to retrieve game history records: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  public async getGameHistoryById(id: string): Promise<GameHistoryRecord | null> {
    try {
      const db = await this.appDb.getDatabase();
      const row = await db.getFirstAsync<GameHistoryRecord>(
        'SELECT * FROM game_history WHERE id = ?;',
        id
      );
      return row ?? null;
    } catch (error) {
      throw new Error(
        `Failed to retrieve game history record [id: ${id}]: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  public async deleteGameHistory(id: string): Promise<boolean> {
    try {
      const db = await this.appDb.getDatabase();
      const result = await db.runAsync('DELETE FROM game_history WHERE id = ?;', id);
      return result.changes > 0;
    } catch (error) {
      throw new Error(
        `Failed to delete game history record [id: ${id}]: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  public async deleteAllGameHistory(): Promise<boolean> {
    try {
      const db = await this.appDb.getDatabase();
      const result = await db.runAsync('DELETE FROM game_history;');
      return result.changes >= 0;
    } catch (error) {
      throw new Error(
        `Failed to clear all game history records: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  public async getCareerStatistics(): Promise<CareerStatistics> {
    try {
      const db = await this.appDb.getDatabase();
      const records = await db.getAllAsync<GameHistoryRecord>(
        'SELECT score, successfulTags, accuracy, result FROM game_history;'
      );

      const totalMatches = records.length;
      if (totalMatches === 0) {
        return {
          totalMatches: 0,
          victories: 0,
          defeats: 0,
          draws: 0,
          winRate: 0,
          highScore: 0,
          totalTags: 0,
          averageAccuracy: 0,
        };
      }

      let victories = 0;
      let defeats = 0;
      let draws = 0;
      let highScore = 0;
      let totalTags = 0;
      let accuracySum = 0;

      for (const r of records) {
        if (r.result === 'VICTORY') victories += 1;
        else if (r.result === 'DEFEAT') defeats += 1;
        else draws += 1;

        if (r.score > highScore) highScore = r.score;
        totalTags += r.successfulTags;
        accuracySum += r.accuracy;
      }

      const winRate = Math.round((victories / totalMatches) * 100);
      const averageAccuracy = Math.round(accuracySum / totalMatches);

      return {
        totalMatches,
        victories,
        defeats,
        draws,
        winRate,
        highScore,
        totalTags,
        averageAccuracy,
      };
    } catch (error) {
      throw new Error(
        `Failed to compute career statistics: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
}
