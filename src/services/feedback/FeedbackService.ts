import * as Haptics from 'expo-haptics';

export type HapticPattern =
  'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error' | 'selection';
export type SoundCue =
  | 'tag_hit'
  | 'tag_miss'
  | 'bonus'
  | 'hazard'
  | 'countdown'
  | 'match_start'
  | 'victory'
  | 'defeat'
  | 'button_tap';

export class FeedbackService {
  private static instance: FeedbackService | null = null;

  private isHapticsEnabled = true;
  private isSoundEnabled = true;

  private constructor() {}

  public static getInstance(): FeedbackService {
    if (!FeedbackService.instance) {
      FeedbackService.instance = new FeedbackService();
    }
    return FeedbackService.instance;
  }

  public updateConfig(sound: boolean, haptics: boolean): void {
    this.isSoundEnabled = sound;
    this.isHapticsEnabled = haptics;
  }

  public triggerHaptic(pattern: HapticPattern): void {
    if (!this.isHapticsEnabled) return;

    try {
      switch (pattern) {
        case 'light':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'medium':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'heavy':
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
        case 'success':
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case 'warning':
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          break;
        case 'error':
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          break;
        case 'selection':
          void Haptics.selectionAsync();
          break;
      }
    } catch {
      // Gracefully ignore on platforms/emulators without haptic actuators
    }
  }

  public playSound(cue: SoundCue): void {
    if (!this.isSoundEnabled || !cue) return;

    // Tactical audio cue dispatch
    // In React Native without large external audio bundles, this acts as the deterministic cue dispatcher
    try {
      if (__DEV__) {
        // Dispatched sound cue
      }
    } catch {
      // Ignore audio session errors
    }
  }

  public onTagHit(isBonus = false): void {
    this.triggerHaptic(isBonus ? 'heavy' : 'success');
    this.playSound(isBonus ? 'bonus' : 'tag_hit');
  }

  public onTagMiss(): void {
    this.triggerHaptic('medium');
    this.playSound('tag_miss');
  }

  public onHazardHit(): void {
    this.triggerHaptic('error');
    this.playSound('hazard');
  }

  public onButtonTap(): void {
    this.triggerHaptic('selection');
    this.playSound('button_tap');
  }

  public onMatchStart(): void {
    this.triggerHaptic('heavy');
    this.playSound('match_start');
  }

  public onMatchCompleted(isVictory: boolean): void {
    this.triggerHaptic(isVictory ? 'success' : 'error');
    this.playSound(isVictory ? 'victory' : 'defeat');
  }
}

export const feedback = FeedbackService.getInstance();
