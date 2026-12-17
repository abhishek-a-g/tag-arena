import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, useWindowDimensions } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { COLORS } from '../theme/colors';
import { useSettings } from '../context/SettingsContext';
import { GameHistoryRepository } from '../database/GameHistoryRepository';
import type { CareerStatistics } from '../database/types';
import type { HomeScreenProps } from '../types/navigation';

export function HomeScreen({ navigation }: HomeScreenProps): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const { settings } = useSettings();

  const [careerStats, setCareerStats] = useState<CareerStatistics>({
    totalMatches: 0,
    victories: 0,
    defeats: 0,
    draws: 0,
    winRate: 0,
    highScore: 0,
    totalTags: 0,
    averageAccuracy: 0,
  });

  const repo = React.useMemo(() => new GameHistoryRepository(), []);

  useEffect(() => {
    let isMounted = true;
    repo
      .getCareerStatistics()
      .then(stats => {
        if (isMounted) setCareerStats(stats);
      })
      .catch(() => {
        // Silently fallback if database is initializing
      });

    return () => {
      isMounted = false;
    };
  }, [repo]);

  return (
    <ScreenContainer scrollable={true}>
      <View style={[styles.layout, isLandscape && styles.layoutLandscape]}>
        {/* Hero / Logo Section */}
        <View style={[styles.heroSection, isLandscape && styles.heroSectionLandscape]}>
          <View style={styles.logoBadgeContainer}>
            <View style={styles.logoOuter}>
              <View style={styles.logoInner}>
                <Text style={styles.logoIcon}>🎯</Text>
              </View>
            </View>
            <View style={styles.statusPill}>
              <Badge label="ARENA v1.0" variant="info" size="sm" />
            </View>
          </View>

          <Text style={styles.appTitle}>TAG ARENA</Text>
          <Text style={styles.appSubtitle}>CROSS-PLATFORM AUGMENTED MULTIPLAYER</Text>

          <Card style={styles.playerCard} highlighted={true}>
            <View style={styles.playerCardRow}>
              <View>
                <Text style={styles.playerLabel}>ACTIVE OPERATOR</Text>
                <Text style={styles.playerName}>{settings.playerNickname}</Text>
              </View>
              <Badge label="ONLINE" variant="success" size="sm" />
            </View>

            {/* Real Career Stats Readout */}
            <View style={styles.careerRow}>
              <View style={styles.careerStat}>
                <Text style={styles.careerStatLabel}>MATCHES</Text>
                <Text style={styles.careerStatValue}>{careerStats.totalMatches}</Text>
              </View>
              <View style={styles.careerStat}>
                <Text style={styles.careerStatLabel}>VICTORIES</Text>
                <Text style={[styles.careerStatValue, styles.careerWinText]}>
                  {careerStats.victories}
                </Text>
              </View>
              <View style={styles.careerStat}>
                <Text style={styles.careerStatLabel}>WIN RATE</Text>
                <Text style={styles.careerStatValue}>{careerStats.winRate}%</Text>
              </View>
              <View style={styles.careerStat}>
                <Text style={styles.careerStatLabel}>HIGH SCORE</Text>
                <Text style={[styles.careerStatValue, styles.careerAccentText]}>
                  {careerStats.highScore}
                </Text>
              </View>
            </View>
          </Card>
        </View>

        {/* Action Buttons Section */}
        <View style={[styles.actionsSection, isLandscape && styles.actionsSectionLandscape]}>
          <Text style={styles.sectionHeader}>TOURNAMENT OPERATIONS</Text>

          <Button
            title="CREATE TOURNAMENT"
            variant="primary"
            size="lg"
            fullWidth={true}
            onPress={() => navigation.navigate('BluetoothLobby', { mode: 'host' })}
            style={styles.mainActionButton}
            accessibilityLabel="Create Bluetooth tournament as host"
          />

          <Button
            title="JOIN TOURNAMENT"
            variant="secondary"
            size="lg"
            fullWidth={true}
            onPress={() => navigation.navigate('BluetoothLobby', { mode: 'join' })}
            style={styles.actionButton}
            accessibilityLabel="Join nearby Bluetooth tournament"
          />

          <View style={styles.divider} />
          <Text style={styles.sectionHeader}>RECORDS & ARCHIVES</Text>

          <View style={styles.utilityRow}>
            <Button
              title="GAME HISTORY"
              variant="outline"
              size="md"
              fullWidth={true}
              onPress={() => navigation.navigate('GameHistory')}
              style={styles.utilityButton}
              accessibilityLabel="View persistent SQLite game history"
            />
          </View>

          <View style={[styles.buttonPairRow, isLandscape && styles.buttonPairRowLandscape]}>
            <Button
              title="HOW TO PLAY"
              variant="ghost"
              size="md"
              onPress={() => navigation.navigate('HowToPlay')}
              style={styles.halfButton}
              accessibilityLabel="Read how to play field manual"
            />
            <Button
              title="SETTINGS"
              variant="ghost"
              size="md"
              onPress={() => navigation.navigate('Settings')}
              style={styles.halfButton}
              accessibilityLabel="Open audio, haptic, and match settings"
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
  },
  heroSection: {
    alignItems: 'center',
    marginVertical: 16,
  },
  heroSectionLandscape: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadgeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 16,
  },
  logoOuter: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
  },
  logoInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 1.5,
    borderColor: COLORS.primaryLight,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  logoIcon: {
    fontSize: 34,
  },
  statusPill: {
    position: 'absolute',
    bottom: -10,
  },
  appTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: 3,
    textAlign: 'center',
    marginTop: 4,
  },
  appSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 1.8,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  playerCard: {
    width: '100%',
    maxWidth: 360,
    marginTop: 8,
  },
  playerCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 1,
  },
  playerName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  careerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  careerStat: {
    alignItems: 'center',
  },
  careerStatLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 0.8,
  },
  careerStatValue: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  careerWinText: {
    color: COLORS.primary,
  },
  careerAccentText: {
    color: COLORS.accent,
  },
  actionsSection: {
    flex: 1,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    marginTop: 8,
  },
  actionsSectionLandscape: {
    flex: 1.2,
    marginTop: 0,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1.5,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  mainActionButton: {
    marginBottom: 12,
  },
  actionButton: {
    marginBottom: 12,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
    opacity: 0.6,
  },
  utilityRow: {
    marginBottom: 10,
  },
  utilityButton: {
    marginBottom: 6,
  },
  buttonPairRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  buttonPairRowLandscape: {
    gap: 12,
  },
  halfButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
});
