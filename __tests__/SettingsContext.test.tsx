import TestRenderer, { act } from 'react-test-renderer';
import { SettingsProvider, useSettings } from '../src/context/SettingsContext';
import type { GameSettings } from '../src/types/game';

describe('SettingsContext', () => {
  it('provides default settings and allows updates and resets', () => {
    let capturedSettings: GameSettings | null = null;
    let updateFn: ((s: Partial<GameSettings>) => void) | null = null;
    let resetFn: (() => void) | null = null;

    function TestConsumer(): null {
      const { settings, updateSettings, resetSettings } = useSettings();
      capturedSettings = settings;
      updateFn = updateSettings;
      resetFn = resetSettings;
      return null;
    }

    act(() => {
      TestRenderer.create(
        <SettingsProvider>
          <TestConsumer />
        </SettingsProvider>
      );
    });

    expect(capturedSettings).not.toBeNull();
    const current = capturedSettings as unknown as GameSettings;
    expect(current.playerNickname).toBe('LaserStriker');
    expect(current.soundEnabled).toBe(true);
    expect(current.hapticFeedbackEnabled).toBe(true);
    expect(current.gameDurationSeconds).toBe(60);
    expect(current.maxPlayers).toBe(8);

    // Test partial update
    act(() => {
      if (updateFn) {
        updateFn({ playerNickname: 'GhostOperative', gameDurationSeconds: 120 });
      }
    });

    const updated = capturedSettings as unknown as GameSettings;
    expect(updated.playerNickname).toBe('GhostOperative');
    expect(updated.gameDurationSeconds).toBe(120);
    expect(updated.soundEnabled).toBe(true);

    // Test reset
    act(() => {
      if (resetFn) {
        resetFn();
      }
    });

    const reset = capturedSettings as unknown as GameSettings;
    expect(reset.playerNickname).toBe('LaserStriker');
    expect(reset.gameDurationSeconds).toBe(60);
  });
});
