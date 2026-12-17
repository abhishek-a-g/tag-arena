export function formatTimer(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins}m ${secs}s`;
}

export function calculateAccuracy(hits: number, shots: number): number {
  if (shots <= 0) return 100;
  if (hits <= 0) return 0;
  const ratio = (hits / shots) * 100;
  return Math.min(100, Math.max(0, Math.round(ratio)));
}

export function determineOutcome(
  score: number,
  victoryThreshold: number = 500
): 'VICTORY' | 'DEFEAT' {
  return score >= victoryThreshold ? 'VICTORY' : 'DEFEAT';
}

export function calculateHitScore(basePoints: number, comboStreak: number = 1): number {
  const multiplier = Math.max(1, Math.min(5, Math.floor(comboStreak / 3) + 1));
  return basePoints * multiplier;
}
