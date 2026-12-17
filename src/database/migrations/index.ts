import { migration001, type Migration } from './001_initial_schema';

export const MIGRATIONS: Migration[] = [migration001];

export type { Migration };
