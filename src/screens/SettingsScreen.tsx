import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Switch,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { COLORS } from '../theme/colors';
import { useSettings } from '../context/SettingsContext';
import type { SettingsScreenProps } from '../types/navigation';

const GAME_DURATIONS = [30, 60, 120, 180];
const MAX_PLAYERS_OPTIONS = [2, 4, 8, 16];

export function SettingsScreen({ navigation }: SettingsScreenProps): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const { settings, updateSettings, resetSettings } = useSettings();

  const [nickname, setNickname] = useState<string>(settings.playerNickname);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(settings.soundEnabled);
  const [hapticEnabled, setHapticEnabled] = useState<boolean>(settings.hapticFeedbackEnabled);
  const [duration, setDuration] = useState<number>(settings.gameDurationSeconds);
  const [maxPlayers, setMaxPlayers] = useState<number>(settings.maxPlayers);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const handleSave = (): void => {
    const trimmed = nickname.trim() || 'LaserStriker';
    updateSettings({
      playerNickname: trimmed,
      soundEnabled,
      hapticFeedbackEnabled: hapticEnabled,
      gameDurationSeconds: duration,
      maxPlayers,
    });
    setSaveMessage('SETTINGS SAVED TO ARENA CORE');
    setTimeout(() => {
      setSaveMessage(null);
    }, 2000);
  };

  const handleReset = (): void => {
    resetSettings();
    setNickname('LaserStriker');
    setSoundEnabled(true);
    setHapticEnabled(true);
    setDuration(60);
    setMaxPlayers(8);
    setSaveMessage('RESTORED DEFAULT CONFIGURATION');
    setTimeout(() => {
      setSaveMessage(null);
    }, 2000);
  };

  return (
    <ScreenContainer
      title="SETTINGS"
      subtitle="SYSTEM CONFIGURATION"
      onBack={() => navigation.navigate('Home')}
      scrollable={true}
    >
      <View style={[styles.layout, isLandscape && styles.layoutLandscape]}>
        {/* Left Column: Operator Profile & Match Parameters */}
        <View style={[styles.column, isLandscape && styles.columnLandscape]}>
          <Card title="OPERATOR PROFILE" style={styles.card}>
            <Text style={styles.inputLabel}>PLAYER CALLSIGN / NICKNAME</Text>
            <TextInput
              style={styles.textInput}
              value={nickname}
              onChangeText={setNickname}
              placeholder="Enter Callsign..."
              placeholderTextColor={COLORS.textMuted}
              maxLength={16}
              autoCapitalize="characters"
              accessibilityLabel="Player callsign nickname input"
            />
            <Text style={styles.inputHelp}>
              Max 16 characters. Displayed on arena leaderboards.
            </Text>
          </Card>

          <Card title="AUDIO & HAPTICS" style={styles.card}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>SOUND EFFECTS</Text>
                <Text style={styles.settingDescription}>
                  Tactical laser audio, lock-on alerts and hits
                </Text>
              </View>
              <Switch
                value={soundEnabled}
                onValueChange={setSoundEnabled}
                trackColor={{ false: COLORS.border, true: COLORS.primaryDark }}
                thumbColor={soundEnabled ? COLORS.primaryLight : '#94A3B8'}
                accessibilityLabel="Toggle sound effects"
              />
            </View>

            <View style={[styles.settingRow, styles.borderTop]}>
              <View style={styles.settingInfo}>
                <Text style={styles.settingTitle}>HAPTIC VIBRATION</Text>
                <Text style={styles.settingDescription}>
                  Tactile rumble upon tag registration and reticle lock
                </Text>
              </View>
              <Switch
                value={hapticEnabled}
                onValueChange={setHapticEnabled}
                trackColor={{ false: COLORS.border, true: COLORS.primaryDark }}
                thumbColor={hapticEnabled ? COLORS.primaryLight : '#94A3B8'}
                accessibilityLabel="Toggle haptic vibration feedback"
              />
            </View>
          </Card>
        </View>

        {/* Right Column: Game Rule Defaults & Action Buttons */}
        <View style={[styles.column, isLandscape && styles.columnLandscape]}>
          <Card title="DEFAULT MATCH RULES" style={styles.card}>
            <Text style={styles.inputLabel}>MATCH DURATION</Text>
            <View style={styles.pillRow}>
              {GAME_DURATIONS.map(d => (
                <TouchableOpacity
                  key={d}
                  style={[styles.pillOption, duration === d && styles.pillOptionActive]}
                  onPress={() => setDuration(d)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.pillText, duration === d && styles.pillTextActive]}>
                    {d}s
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.inputLabel, styles.sectionTopSpace]}>MAXIMUM ARENA PLAYERS</Text>
            <View style={styles.pillRow}>
              {MAX_PLAYERS_OPTIONS.map(p => (
                <TouchableOpacity
                  key={p}
                  style={[styles.pillOption, maxPlayers === p && styles.pillOptionActive]}
                  onPress={() => setMaxPlayers(p)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.pillText, maxPlayers === p && styles.pillTextActive]}>
                    {p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>

          {/* Feedback & Actions */}
          {saveMessage && (
            <View style={styles.toastContainer}>
              <Badge label={saveMessage} variant="success" size="md" />
            </View>
          )}

          <View style={styles.actions}>
            <Button
              title="APPLY & SAVE SETTINGS"
              variant="primary"
              size="md"
              fullWidth={true}
              onPress={handleSave}
              style={styles.actionButton}
            />

            <Button
              title="RESTORE FACTORY DEFAULTS"
              variant="ghost"
              size="sm"
              fullWidth={true}
              onPress={handleReset}
            />
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  layout: {
    flex: 1,
  },
  layoutLandscape: {
    flexDirection: 'row',
    gap: 20,
    alignItems: 'flex-start',
  },
  column: {
    marginBottom: 8,
  },
  columnLandscape: {
    flex: 1,
    marginBottom: 0,
  },
  card: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionTopSpace: {
    marginTop: 14,
  },
  textInput: {
    backgroundColor: COLORS.surfaceHighlight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 1,
  },
  inputHelp: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 6,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  borderTop: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 6,
    paddingTop: 12,
  },
  settingInfo: {
    flex: 1,
    paddingRight: 16,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 0.8,
  },
  settingDescription: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pillOption: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.surfaceHighlight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillOptionActive: {
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
    borderColor: COLORS.primary,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  pillTextActive: {
    color: COLORS.primary,
  },
  toastContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  actions: {
    marginTop: 8,
  },
  actionButton: {
    marginBottom: 8,
  },
});
