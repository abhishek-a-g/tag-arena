export type MatchResult = 'VICTORY' | 'DEFEAT' | 'DRAW';

export interface GameHistoryRecord {
  id: string;
  tournamentId: string;
  playerId: string;
  playerNickname: string;
  startedAt: number; // epoch ms
  endedAt: number; // epoch ms
  duration: number; // duration in seconds
  score: number;
  successfulTags: number;
  attemptedTags: number;
  accuracy: number; // 0 - 100
  result: MatchResult;
  createdAt: number; // epoch ms
}

export type CreateGameHistoryInput = Omit<GameHistoryRecord, 'createdAt'> & {
  createdAt?: number;
};

export interface GameHistoryFilter {
  result?: MatchResult;
  limit?: number;
  offset?: number;
}

export interface CareerStatistics {
  totalMatches: number;
  victories: number;
  defeats: number;
  draws: number;
  winRate: number;
  highScore: number;
  totalTags: number;
  averageAccuracy: number;
}
