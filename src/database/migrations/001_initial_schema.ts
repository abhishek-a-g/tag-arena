import type { SQLiteDatabase } from 'expo-sqlite';

export interface Migration {
  version: number;
  name: string;
  up: (db: SQLiteDatabase) => Promise<void>;
  down?: (db: SQLiteDatabase) => Promise<void>;
}

export const migration001: Migration = {
  version: 1,
  name: '001_initial_schema',
  up: async (db: SQLiteDatabase): Promise<void> => {
    // Create game_history table
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS game_history (
        id TEXT PRIMARY KEY NOT NULL,
        tournamentId TEXT NOT NULL,
        playerId TEXT NOT NULL,
        playerNickname TEXT NOT NULL,
        startedAt INTEGER NOT NULL,
        endedAt INTEGER NOT NULL,
        duration INTEGER NOT NULL,
        score INTEGER NOT NULL,
        successfulTags INTEGER NOT NULL,
        attemptedTags INTEGER NOT NULL,
        accuracy INTEGER NOT NULL,
        result TEXT NOT NULL,
        createdAt INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_game_history_tournament_id ON game_history(tournamentId);
      CREATE INDEX IF NOT EXISTS idx_game_history_player_id ON game_history(playerId);
      CREATE INDEX IF NOT EXISTS idx_game_history_created_at ON game_history(createdAt DESC);
      CREATE INDEX IF NOT EXISTS idx_game_history_result ON game_history(result);
    `);
  },
  down: async (db: SQLiteDatabase): Promise<void> => {
    await db.execAsync(`
      DROP INDEX IF EXISTS idx_game_history_result;
      DROP INDEX IF EXISTS idx_game_history_created_at;
      DROP INDEX IF EXISTS idx_game_history_player_id;
      DROP INDEX IF EXISTS idx_game_history_tournament_id;
      DROP TABLE IF EXISTS game_history;
    `);
  },
};
