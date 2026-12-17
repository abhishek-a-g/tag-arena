import {
  formatTimer,
  formatDuration,
  calculateAccuracy,
  determineOutcome,
  calculateHitScore,
} from '../src/core/utils';

describe('Game Core Utilities', () => {
  describe('formatTimer', () => {
    it('formats 0 seconds correctly as 00:00', () => {
      expect(formatTimer(0)).toBe('00:00');
    });

    it('formats seconds under one minute with padding', () => {
      expect(formatTimer(9)).toBe('00:09');
      expect(formatTimer(45)).toBe('00:45');
    });

    it('formats multi-minute durations accurately', () => {
      expect(formatTimer(60)).toBe('01:00');
      expect(formatTimer(125)).toBe('02:05');
      expect(formatTimer(600)).toBe('10:00');
    });

    it('handles negative or invalid values gracefully', () => {
      expect(formatTimer(-10)).toBe('00:00');
    });
  });

  describe('formatDuration', () => {
    it('formats durations in m and s notation', () => {
      expect(formatDuration(0)).toBe('0m 0s');
      expect(formatDuration(45)).toBe('0m 45s');
      expect(formatDuration(75)).toBe('1m 15s');
    });
  });

  describe('calculateAccuracy', () => {
    it('returns 100% when no shots have been fired', () => {
      expect(calculateAccuracy(0, 0)).toBe(100);
    });

    it('returns 0% when shots fired but 0 hits', () => {
      expect(calculateAccuracy(0, 5)).toBe(0);
    });

    it('calculates correct percentages rounded to nearest integer', () => {
      expect(calculateAccuracy(1, 2)).toBe(50);
      expect(calculateAccuracy(7, 10)).toBe(70);
      expect(calculateAccuracy(2, 3)).toBe(67);
      expect(calculateAccuracy(10, 10)).toBe(100);
    });
  });

  describe('determineOutcome', () => {
    it('declares VICTORY when score meets or exceeds default threshold', () => {
      expect(determineOutcome(500)).toBe('VICTORY');
      expect(determineOutcome(750)).toBe('VICTORY');
    });

    it('declares DEFEAT when score is below threshold', () => {
      expect(determineOutcome(499)).toBe('DEFEAT');
      expect(determineOutcome(0)).toBe('DEFEAT');
    });

    it('honors custom thresholds', () => {
      expect(determineOutcome(200, 200)).toBe('VICTORY');
      expect(determineOutcome(199, 200)).toBe('DEFEAT');
    });
  });

  describe('calculateHitScore', () => {
    it('returns base points for starting combo streak', () => {
      expect(calculateHitScore(100, 1)).toBe(100);
      expect(calculateHitScore(250, 2)).toBe(250);
    });

    it('applies combo multiplier for higher streaks', () => {
      expect(calculateHitScore(100, 3)).toBe(200); // multiplier 2
      expect(calculateHitScore(100, 6)).toBe(300); // multiplier 3
      expect(calculateHitScore(100, 9)).toBe(400); // multiplier 4
      expect(calculateHitScore(100, 20)).toBe(500); // capped at multiplier 5
    });
  });
});
