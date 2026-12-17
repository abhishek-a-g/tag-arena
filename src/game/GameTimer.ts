export type TimerPhase = 'IDLE' | 'COUNTDOWN' | 'ACTIVE' | 'PAUSED' | 'EXPIRED';

export interface GameTimerCallbacks {
  onCountdownTick?: (remainingSeconds: number) => void;
  onMatchTick?: (remainingSeconds: number, elapsedSeconds: number) => void;
  onExpired?: () => void;
}

export class GameTimer {
  private countdownDuration: number;
  private matchDuration: number;

  private phase: TimerPhase = 'IDLE';
  private countdownRemaining: number;
  private matchRemaining: number;
  private matchElapsed: number = 0;

  private timerHandle: ReturnType<typeof setInterval> | null = null;
  private readonly callbacks: GameTimerCallbacks;

  constructor(
    countdownSeconds: number,
    matchDurationSeconds: number,
    callbacks: GameTimerCallbacks = {}
  ) {
    this.countdownDuration = Math.max(0, countdownSeconds);
    this.matchDuration = Math.max(1, matchDurationSeconds);
    this.countdownRemaining = this.countdownDuration;
    this.matchRemaining = this.matchDuration;
    this.callbacks = callbacks;
  }

  public getPhase(): TimerPhase {
    return this.phase;
  }

  public getCountdownRemaining(): number {
    return this.countdownRemaining;
  }

  public getMatchRemaining(): number {
    return this.matchRemaining;
  }

  public getMatchElapsed(): number {
    return this.matchElapsed;
  }

  public startCountdown(): void {
    if (this.phase !== 'IDLE') return;

    if (this.countdownDuration === 0) {
      this.startMatch();
      this.callbacks.onCountdownTick?.(0);
      return;
    }

    this.phase = 'COUNTDOWN';
    this.countdownRemaining = this.countdownDuration;
    this.callbacks.onCountdownTick?.(this.countdownRemaining);
  }

  public startMatch(): void {
    this.phase = 'ACTIVE';
    this.callbacks.onMatchTick?.(this.matchRemaining, this.matchElapsed);
  }

  public pause(): void {
    if (this.phase === 'ACTIVE' || this.phase === 'COUNTDOWN') {
      this.phase = 'PAUSED';
      this.stopInterval();
    }
  }

  public resume(): void {
    if (this.phase === 'PAUSED') {
      this.phase = 'ACTIVE';
    }
  }

  public stop(): void {
    this.stopInterval();
    this.phase = 'EXPIRED';
  }

  public reset(): void {
    this.stopInterval();
    this.phase = 'IDLE';
    this.countdownRemaining = this.countdownDuration;
    this.matchRemaining = this.matchDuration;
    this.matchElapsed = 0;
  }

  /**
   * Deterministic time step, ideal for unit testing and frame-independent updates
   */
  public advanceSeconds(seconds: number = 1): void {
    if (this.phase === 'COUNTDOWN') {
      this.countdownRemaining = Math.max(0, this.countdownRemaining - seconds);
      this.callbacks.onCountdownTick?.(this.countdownRemaining);

      if (this.countdownRemaining <= 0) {
        this.startMatch();
      }
      return;
    }

    if (this.phase === 'ACTIVE') {
      const step = Math.min(seconds, this.matchRemaining);
      this.matchRemaining -= step;
      this.matchElapsed += step;

      this.callbacks.onMatchTick?.(this.matchRemaining, this.matchElapsed);

      if (this.matchRemaining <= 0) {
        this.phase = 'EXPIRED';
        this.stopInterval();
        this.callbacks.onExpired?.();
      }
    }
  }

  /**
   * Starts a real-time interval (1000ms ticks)
   */
  public startRealTimeInterval(): void {
    this.stopInterval();
    this.timerHandle = setInterval(() => {
      this.advanceSeconds(1);
    }, 1000);
  }

  private stopInterval(): void {
    if (this.timerHandle) {
      clearInterval(this.timerHandle);
      this.timerHandle = null;
    }
  }
}
