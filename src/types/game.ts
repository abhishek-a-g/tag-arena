export interface TargetItem {
  id: string;
  xPercent: number; // 10% - 90%
  yPercent: number; // 10% - 85%
  points: number;
  type: 'standard' | 'bonus' | 'hazard';
}

export interface GameResultData {
  matchId: string;
  date: string;
  durationSeconds: number;
  score: number;
  tagsHit: number;
  tagsMissed: number;
  accuracy: number; // 0 - 100 percentage
  outcome: 'VICTORY' | 'DEFEAT' | 'DRAW';
  winnerName: string;
  playerRank: number;
  totalPlayers: number;
}

export interface HistoricalMatchItem {
  id: string;
  date: string;
  durationSeconds: number;
  score: number;
  outcome: 'VICTORY' | 'DEFEAT' | 'DRAW';
  tagsHit: number;
  accuracy: number;
  opponentCount: number;
  arenaName: string;
}

export interface GameSettings {
  soundEnabled: boolean;
  hapticFeedbackEnabled: boolean;
  playerNickname: string;
  gameDurationSeconds: number; // 30, 60, 120, 180
  maxPlayers: number; // 2, 4, 8, 16
}
