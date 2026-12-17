export interface GameRules {
  durationSeconds: number;
  countdownSeconds: number;
  victoryScoreThreshold: number;
  pointsStandardTag: number;
  pointsBonusTag: number;
  penaltyHazardTag: number;
  streakIncrement: number; // consecutive tags needed to increase multiplier (default: 3)
  maxMultiplier: number; // maximum streak multiplier (default: 5)
  maxPlayers: number;
  minPlayers: number;
}

export const DEFAULT_GAME_RULES: GameRules = {
  durationSeconds: 60,
  countdownSeconds: 3,
  victoryScoreThreshold: 500,
  pointsStandardTag: 100,
  pointsBonusTag: 250,
  penaltyHazardTag: -50,
  streakIncrement: 3,
  maxMultiplier: 5,
  maxPlayers: 8,
  minPlayers: 1,
};

export function validateGameRules(rules: Partial<GameRules>): GameRules {
  const merged: GameRules = {
    ...DEFAULT_GAME_RULES,
    ...rules,
  };

  if (merged.durationSeconds <= 0) {
    throw new Error('Game duration must be greater than 0 seconds.');
  }

  if (merged.countdownSeconds < 0) {
    throw new Error('Countdown cannot be negative.');
  }

  if (merged.minPlayers < 1) {
    throw new Error('Minimum players must be at least 1.');
  }

  if (merged.maxPlayers < merged.minPlayers) {
    throw new Error('Maximum players cannot be less than minimum players.');
  }

  if (merged.streakIncrement <= 0) {
    throw new Error('Streak increment must be at least 1.');
  }

  if (merged.maxMultiplier < 1) {
    throw new Error('Max multiplier must be at least 1.');
  }

  return merged;
}
