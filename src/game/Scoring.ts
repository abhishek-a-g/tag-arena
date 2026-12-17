import type { TargetType } from './GameEvent';
import type { GameRules } from './GameRules';

export interface PlayerScoreState {
  playerId: string;
  score: number;
  tagsHit: number;
  tagsMissed: number;
  shotsFired: number;
  accuracy: number; // 0 to 100 percentage
  currentStreak: number;
  maxStreak: number;
  currentMultiplier: number;
}

export interface LeaderboardEntry extends PlayerScoreState {
  rank: number;
  isWinner: boolean;
}

export class ScoringEngine {
  private readonly rules: GameRules;
  private readonly playerScores: Map<string, PlayerScoreState> = new Map();

  constructor(rules: GameRules) {
    this.rules = rules;
  }

  public registerPlayer(playerId: string): void {
    if (!this.playerScores.has(playerId)) {
      this.playerScores.set(playerId, {
        playerId,
        score: 0,
        tagsHit: 0,
        tagsMissed: 0,
        shotsFired: 0,
        accuracy: 100,
        currentStreak: 0,
        maxStreak: 0,
        currentMultiplier: 1,
      });
    }
  }

  public removePlayer(playerId: string): void {
    this.playerScores.delete(playerId);
  }

  public recordTag(playerId: string, targetType: TargetType): number {
    this.registerPlayer(playerId);
    const state = this.playerScores.get(playerId)!;

    state.shotsFired += 1;

    let pointsAwarded = 0;

    if (targetType === 'hazard') {
      // Hazard breaks streak and deducts points
      state.currentStreak = 0;
      state.currentMultiplier = 1;
      pointsAwarded = this.rules.penaltyHazardTag;
      state.score = Math.max(0, state.score + pointsAwarded);
    } else {
      state.tagsHit += 1;
      state.currentStreak += 1;
      if (state.currentStreak > state.maxStreak) {
        state.maxStreak = state.currentStreak;
      }

      // Calculate streak multiplier
      const calculatedMultiplier = Math.floor(state.currentStreak / this.rules.streakIncrement) + 1;
      state.currentMultiplier = Math.min(this.rules.maxMultiplier, calculatedMultiplier);

      const basePoints =
        targetType === 'bonus' ? this.rules.pointsBonusTag : this.rules.pointsStandardTag;

      pointsAwarded = basePoints * state.currentMultiplier;
      state.score += pointsAwarded;
    }

    state.accuracy = this.calculateAccuracy(state.tagsHit, state.shotsFired);
    return pointsAwarded;
  }

  public recordMiss(playerId: string): void {
    this.registerPlayer(playerId);
    const state = this.playerScores.get(playerId)!;

    state.shotsFired += 1;
    state.tagsMissed += 1;
    state.currentStreak = 0;
    state.currentMultiplier = 1;

    state.accuracy = this.calculateAccuracy(state.tagsHit, state.shotsFired);
  }

  public getPlayerScore(playerId: string): PlayerScoreState | undefined {
    return this.playerScores.get(playerId);
  }

  public getAllScores(): PlayerScoreState[] {
    return Array.from(this.playerScores.values());
  }

  public getLeaderboard(): LeaderboardEntry[] {
    const sorted = Array.from(this.playerScores.values()).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return b.tagsHit - a.tagsHit;
    });

    const topScore = sorted.length > 0 ? sorted[0].score : 0;

    return sorted.map((entry, index) => ({
      ...entry,
      rank: index + 1,
      isWinner: entry.score > 0 && entry.score === topScore,
    }));
  }

  public calculateAccuracy(hits: number, shots: number): number {
    if (shots <= 0) return 100;
    if (hits <= 0) return 0;
    const ratio = (hits / shots) * 100;
    return Math.min(100, Math.max(0, Math.round(ratio)));
  }

  public reset(): void {
    this.playerScores.clear();
  }
}
