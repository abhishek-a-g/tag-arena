import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  type ReactNode,
} from 'react';
import type { GameSettings } from '../types/game';
import { feedback } from '../services/feedback/FeedbackService';

const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  hapticFeedbackEnabled: true,
  playerNickname: 'LaserStriker',
  gameDurationSeconds: 60,
  maxPlayers: 8,
};

interface SettingsContextValue {
  settings: GameSettings;
  updateSettings: (newSettings: Partial<GameSettings>) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    feedback.updateConfig(settings.soundEnabled, settings.hapticFeedbackEnabled);
  }, [settings.soundEnabled, settings.hapticFeedbackEnabled]);

  const updateSettings = (partial: Partial<GameSettings>): void => {
    setSettings(prev => ({ ...prev, ...partial }));
  };

  const resetSettings = (): void => {
    setSettings(DEFAULT_SETTINGS);
  };

  const value = useMemo(
    () => ({
      settings,
      updateSettings,
      resetSettings,
    }),
    [settings]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
