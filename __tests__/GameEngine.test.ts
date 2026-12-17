import { GameEngine } from '../src/game/GameEngine';
import { GameSession } from '../src/game/GameSession';
import { GameTimer } from '../src/game/GameTimer';
import { ScoringEngine } from '../src/game/Scoring';
import { validateGameRules, DEFAULT_GAME_RULES } from '../src/game/GameRules';
import { resetSequenceCounter, type TagScoredEvent } from '../src/game/GameEvent';

describe('Standalone Game Engine Test Suite', () => {
  beforeEach(() => {
    resetSequenceCounter();
  });

  describe('GameRules', () => {
    it('validates default rules successfully', () => {
      const rules = validateGameRules({});
      expect(rules.durationSeconds).toBe(DEFAULT_GAME_RULES.durationSeconds);
      expect(rules.pointsStandardTag).toBe(100);
      expect(rules.pointsBonusTag).toBe(250);
      expect(rules.penaltyHazardTag).toBe(-50);
      expect(rules.maxMultiplier).toBe(5);
    });

    it('throws error for invalid configurations', () => {
      expect(() => validateGameRules({ durationSeconds: 0 })).toThrow();
      expect(() => validateGameRules({ countdownSeconds: -1 })).toThrow();
      expect(() => validateGameRules({ minPlayers: 0 })).toThrow();
      expect(() => validateGameRules({ maxPlayers: 1, minPlayers: 2 })).toThrow();
    });
  });

  describe('ScoringEngine', () => {
    let scoring: ScoringEngine;

    beforeEach(() => {
      scoring = new ScoringEngine(DEFAULT_GAME_RULES);
      scoring.registerPlayer('p1');
    });

    it('records standard tags and calculates base score', () => {
      const points = scoring.recordTag('p1', 'standard');
      expect(points).toBe(100);

      const score = scoring.getPlayerScore('p1');
      expect(score?.score).toBe(100);
      expect(score?.tagsHit).toBe(1);
      expect(score?.shotsFired).toBe(1);
      expect(score?.accuracy).toBe(100);
      expect(score?.currentStreak).toBe(1);
      expect(score?.currentMultiplier).toBe(1);
    });

    it('records bonus tags and calculates higher score', () => {
      const points = scoring.recordTag('p1', 'bonus');
      expect(points).toBe(250);

      const score = scoring.getPlayerScore('p1');
      expect(score?.score).toBe(250);
    });

    it('increments streak multiplier every 3 tags up to maxMultiplier (5x)', () => {
      // Tags 1 and 2: multiplier 1x
      scoring.recordTag('p1', 'standard'); // 100
      scoring.recordTag('p1', 'standard'); // 100
      expect(scoring.getPlayerScore('p1')?.currentMultiplier).toBe(1);

      // Tag 3: triggers 2x multiplier
      const pts3 = scoring.recordTag('p1', 'standard');
      expect(pts3).toBe(200);
      expect(scoring.getPlayerScore('p1')?.currentMultiplier).toBe(2);

      // Tags 4 & 5
      scoring.recordTag('p1', 'standard'); // 200
      scoring.recordTag('p1', 'standard'); // 200

      // Tag 6: triggers 3x multiplier
      const pts6 = scoring.recordTag('p1', 'standard');
      expect(pts6).toBe(300);
      expect(scoring.getPlayerScore('p1')?.currentMultiplier).toBe(3);
    });

    it('breaks streak and applies penalty on hazard target', () => {
      scoring.recordTag('p1', 'standard');
      scoring.recordTag('p1', 'standard');
      scoring.recordTag('p1', 'standard'); // Score = 400, streak = 3, mult = 2

      const penalty = scoring.recordTag('p1', 'hazard');
      expect(penalty).toBe(-50);

      const score = scoring.getPlayerScore('p1');
      expect(score?.score).toBe(350);
      expect(score?.currentStreak).toBe(0);
      expect(score?.currentMultiplier).toBe(1);
    });

    it('calculates accuracy accurately on misses', () => {
      scoring.recordTag('p1', 'standard'); // 1 hit, 1 shot -> 100%
      expect(scoring.getPlayerScore('p1')?.accuracy).toBe(100);

      scoring.recordMiss('p1'); // 1 hit, 2 shots -> 50%
      expect(scoring.getPlayerScore('p1')?.accuracy).toBe(50);
      expect(scoring.getPlayerScore('p1')?.currentStreak).toBe(0);

      scoring.recordMiss('p1'); // 1 hit, 3 shots -> 33%
      expect(scoring.getPlayerScore('p1')?.accuracy).toBe(33);
    });

    it('generates a sorted leaderboard with correct ranks and winners', () => {
      scoring.registerPlayer('p2');
      scoring.registerPlayer('p3');

      scoring.recordTag('p1', 'standard'); // 100
      scoring.recordTag('p1', 'standard'); // 100 -> 200

      scoring.recordTag('p2', 'bonus'); // 250 -> 250
      scoring.recordTag('p2', 'bonus'); // 250 -> 500

      scoring.recordTag('p3', 'standard'); // 100 -> 100

      const leaderboard = scoring.getLeaderboard();
      expect(leaderboard[0].playerId).toBe('p2');
      expect(leaderboard[0].rank).toBe(1);
      expect(leaderboard[0].isWinner).toBe(true);

      expect(leaderboard[1].playerId).toBe('p1');
      expect(leaderboard[1].rank).toBe(2);
      expect(leaderboard[1].isWinner).toBe(false);

      expect(leaderboard[2].playerId).toBe('p3');
      expect(leaderboard[2].rank).toBe(3);
      expect(leaderboard[2].isWinner).toBe(false);
    });
  });

  describe('GameTimer', () => {
    it('manages deterministic countdown and match progression', () => {
      const countdownTicks: number[] = [];
      const matchTicks: number[] = [];
      let expiredCalled = false;

      const timer = new GameTimer(3, 10, {
        onCountdownTick: r => countdownTicks.push(r),
        onMatchTick: r => matchTicks.push(r),
        onExpired: () => {
          expiredCalled = true;
        },
      });

      expect(timer.getPhase()).toBe('IDLE');

      // Start countdown
      timer.startCountdown();
      expect(timer.getPhase()).toBe('COUNTDOWN');
      expect(countdownTicks).toEqual([3]);

      // Advance 1s
      timer.advanceSeconds(1);
      expect(countdownTicks).toEqual([3, 2]);

      // Advance 2s (countdown expires -> match begins)
      timer.advanceSeconds(2);
      expect(timer.getPhase()).toBe('ACTIVE');
      expect(timer.getMatchRemaining()).toBe(10);
      expect(timer.getMatchElapsed()).toBe(0);

      // Advance 5s
      timer.advanceSeconds(5);
      expect(timer.getMatchRemaining()).toBe(5);
      expect(timer.getMatchElapsed()).toBe(5);

      // Pause and resume
      timer.pause();
      expect(timer.getPhase()).toBe('PAUSED');
      timer.advanceSeconds(2); // Should not advance while paused
      expect(timer.getMatchRemaining()).toBe(5);

      timer.resume();
      expect(timer.getPhase()).toBe('ACTIVE');

      // Advance remainder to expiry
      timer.advanceSeconds(5);
      expect(timer.getPhase()).toBe('EXPIRED');
      expect(timer.getMatchRemaining()).toBe(0);
      expect(timer.getMatchElapsed()).toBe(10);
      expect(expiredCalled).toBe(true);
    });
  });

  describe('GameSession', () => {
    let session: GameSession;

    beforeEach(() => {
      session = new GameSession('session-1', 'host-1', DEFAULT_GAME_RULES);
    });

    it('initializes in LOBBY status and adds host participant', () => {
      expect(session.getStatus()).toBe('LOBBY');
      session.addParticipant('host-1', 'HostPlayer');

      const host = session.getParticipant('host-1');
      expect(host?.isHost).toBe(true);
      expect(host?.isReady).toBe(true);
    });

    it('prevents starting countdown until all non-host participants are ready', () => {
      session.addParticipant('host-1', 'HostPlayer');
      session.addParticipant('client-1', 'ClientPlayer');

      // client-1 is not ready
      expect(session.canStartCountdown('host-1')).toBe(false);
      expect(session.transitionToCountdown('host-1')).toBe(false);

      // set client-1 ready
      session.setParticipantReady('client-1', true);
      expect(session.canStartCountdown('host-1')).toBe(true);
      expect(session.transitionToCountdown('host-1')).toBe(true);
      expect(session.getStatus()).toBe('COUNTDOWN');
    });

    it('strictly enforces lifecycle state transitions', () => {
      session.addParticipant('host-1', 'HostPlayer');
      session.transitionToCountdown('host-1');
      expect(session.getStatus()).toBe('COUNTDOWN');

      expect(session.transitionToActive()).toBe(true);
      expect(session.getStatus()).toBe('ACTIVE');

      expect(session.pause()).toBe(true);
      expect(session.getStatus()).toBe('PAUSED');

      expect(session.resume()).toBe(true);
      expect(session.getStatus()).toBe('ACTIVE');

      expect(session.end('HOST_TERMINATED')).toBe(true);
      expect(session.getStatus()).toBe('COMPLETED');
      expect(session.getMetadata().endReason).toBe('HOST_TERMINATED');

      // Once completed, cannot transition back
      expect(session.transitionToActive()).toBe(false);
    });
  });

  describe('GameEngine Integration & Duplicate Protection', () => {
    let engine: GameEngine;

    beforeEach(() => {
      engine = new GameEngine('match-101', 'host-alpha', {
        countdownSeconds: 2,
        durationSeconds: 30,
        minPlayers: 1,
      });
      engine.addPlayer('host-alpha', 'HostStriker');
    });

    it('dispatches events to subscribers and tracks event log', () => {
      const receivedEvents: string[] = [];
      const unsubscribe = engine.subscribe(e => {
        receivedEvents.push(e.type);
      });

      engine.addPlayer('player-beta', 'BetaSniper');
      engine.setPlayerReady('player-beta', true);

      expect(receivedEvents).toContain('PLAYER_JOINED');
      expect(receivedEvents).toContain('PLAYER_READY');

      unsubscribe();
      engine.removePlayer('player-beta');
      // Should not receive after unsubscribe
      expect(receivedEvents).not.toContain('PLAYER_LEFT');
    });

    it('runs tournament lifecycle and updates engine snapshot', () => {
      expect(engine.startTournament('host-alpha')).toBe(true);
      expect(engine.getSnapshot().status).toBe('COUNTDOWN');

      // Advance countdown (2s)
      engine.getTimer().advanceSeconds(2);
      expect(engine.getSnapshot().status).toBe('ACTIVE');

      // Fire tags and misses
      engine.fireTag('host-alpha', 'target-1', 'standard');
      engine.fireTag('host-alpha', 'target-2', 'bonus');
      engine.fireMiss('host-alpha');

      const snapshot = engine.getSnapshot();
      const hostScore = snapshot.scores.find(s => s.playerId === 'host-alpha');
      expect(hostScore?.score).toBe(350); // 100 + 250
      expect(hostScore?.tagsHit).toBe(2);
      expect(hostScore?.shotsFired).toBe(3);
      expect(hostScore?.accuracy).toBe(67);

      // Advance match timer to completion
      engine.getTimer().advanceSeconds(30);
      expect(engine.getSnapshot().status).toBe('COMPLETED');
    });

    it('safely handles duplicate events (idempotency guarantee)', () => {
      engine.startTournament('host-alpha');
      engine.getTimer().advanceSeconds(2); // Active

      const duplicateEventId = 'unique-packet-12345';
      const event: TagScoredEvent = {
        eventId: duplicateEventId,
        type: 'TAG_SCORED',
        timestamp: Date.now(),
        sequenceNumber: 1,
        shooterId: 'host-alpha',
        targetId: 'target-a',
        targetType: 'standard',
        basePoints: 100,
      };

      // First ingestion succeeds
      const firstResult = engine.processEvent(event);
      expect(firstResult).toBe(true);
      expect(engine.getScoring().getPlayerScore('host-alpha')?.score).toBe(100);

      // Duplicate ingestion of the exact same eventId MUST be dropped safely
      const secondResult = engine.processEvent(event);
      expect(secondResult).toBe(false);

      // Score and tagsHit must remain unchanged (no double points)
      expect(engine.getScoring().getPlayerScore('host-alpha')?.score).toBe(100);
      expect(engine.getScoring().getPlayerScore('host-alpha')?.tagsHit).toBe(1);
      expect(engine.getScoring().getPlayerScore('host-alpha')?.shotsFired).toBe(1);
    });

    it('allows host to terminate match prematurely', () => {
      engine.startTournament('host-alpha');
      engine.getTimer().advanceSeconds(2);
      expect(engine.getSnapshot().status).toBe('ACTIVE');

      expect(engine.endSession('HOST_TERMINATED')).toBe(true);
      expect(engine.getSnapshot().status).toBe('COMPLETED');
    });
  });
});
