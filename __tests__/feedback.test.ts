import { FeedbackService } from '../src/services/feedback/FeedbackService';

describe('FeedbackService (Audio & Haptics)', () => {
  let feedback: FeedbackService;

  beforeEach(() => {
    feedback = FeedbackService.getInstance();
    feedback.updateConfig(true, true);
  });

  it('retrieves singleton instance', () => {
    const instance2 = FeedbackService.getInstance();
    expect(feedback).toBe(instance2);
  });

  it('updates configuration for sound and haptics', () => {
    expect(() => {
      feedback.updateConfig(false, false);
      feedback.updateConfig(true, true);
    }).not.toThrow();
  });

  it('triggers haptic patterns safely without throwing on unsupported hardware', () => {
    expect(() => {
      feedback.triggerHaptic('light');
      feedback.triggerHaptic('medium');
      feedback.triggerHaptic('heavy');
      feedback.triggerHaptic('success');
      feedback.triggerHaptic('warning');
      feedback.triggerHaptic('error');
      feedback.triggerHaptic('selection');
    }).not.toThrow();
  });

  it('dispatches gameplay event feedback cues safely', () => {
    expect(() => {
      feedback.onTagHit(false);
      feedback.onTagHit(true);
      feedback.onTagMiss();
      feedback.onHazardHit();
      feedback.onButtonTap();
      feedback.onMatchStart();
      feedback.onMatchCompleted(true);
      feedback.onMatchCompleted(false);
    }).not.toThrow();
  });
});
