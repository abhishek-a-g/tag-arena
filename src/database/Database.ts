import * as SQLite from 'expo-sqlite';
import { MIGRATIONS } from './migrations';

export const DATABASE_NAME = 'tag_arena.db';

export class AppDatabase {
  private static instance: AppDatabase | null = null;
  private db: SQLite.SQLiteDatabase | null = null;
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): AppDatabase {
    if (!AppDatabase.instance) {
      AppDatabase.instance = new AppDatabase();
    }
    return AppDatabase.instance;
  }

  public async getDatabase(): Promise<SQLite.SQLiteDatabase> {
    if (!this.db) {
      await this.initialize();
    }
    return this.db!;
  }

  public async initialize(): Promise<SQLite.SQLiteDatabase> {
    if (this.isInitialized && this.db) {
      return this.db;
    }

    try {
      this.db = await SQLite.openDatabaseAsync(DATABASE_NAME);

      // Enable foreign keys and write-ahead logging (WAL) for speed and concurrency
      await this.db.execAsync(`
        PRAGMA foreign_keys = ON;
        PRAGMA journal_mode = WAL;
      `);

      // Run migrations
      await this.runMigrations(this.db);
      this.isInitialized = true;
      return this.db;
    } catch (error) {
      this.db = null;
      this.isInitialized = false;
      throw new Error(
        `Failed to initialize Tag Arena SQLite database: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  private async runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
    // Ensure migrations ledger table exists
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        applied_at INTEGER NOT NULL
      );
    `);

    // Fetch applied migration versions
    const appliedRows = await db.getAllAsync<{ version: number }>(
      'SELECT version FROM schema_migrations ORDER BY version ASC;'
    );
    const appliedVersions = new Set(appliedRows.map(r => r.version));

    // Execute pending migrations sequentially in order
    for (const migration of MIGRATIONS) {
      if (!appliedVersions.has(migration.version)) {
        await db.withTransactionAsync(async () => {
          await migration.up(db);
          await db.runAsync(
            'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?);',
            migration.version,
            migration.name,
            Date.now()
          );
        });
      }
    }
  }

  public async close(): Promise<void> {
    if (this.db) {
      await this.db.closeAsync();
      this.db = null;
      this.isInitialized = false;
    }
  }

  /**
   * For testing or resetting purposes
   */
  public static resetInstance(): void {
    AppDatabase.instance = null;
  }
}

export async function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  return AppDatabase.getInstance().initialize();
}
