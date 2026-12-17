import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, useWindowDimensions } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { COLORS } from '../theme/colors';
import { formatDuration } from '../core/utils';
import { useSettings } from '../context/SettingsContext';
import { GameHistoryRepository } from '../database/GameHistoryRepository';
import type { GameResultsScreenProps } from '../types/navigation';
import type { GameResultData } from '../types/game';

const DEFAULT_RESULTS: GameResultData = {
  matchId: 'match-default',
  date: new Date().toISOString(),
  durationSeconds: 60,
  score: 850,
  tagsHit: 7,
  tagsMissed: 2,
  accuracy: 78,
  outcome: 'VICTORY' as const,
  winnerName: 'LaserStriker',
  playerRank: 1,
  totalPlayers: 4,
};

export function GameResultsScreen({
  navigation,
  route,
}: GameResultsScreenProps): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const { settings } = useSettings();

  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const results = React.useMemo(
    () => route.params?.results || DEFAULT_RESULTS,
    [route.params?.results]
  );

  const isVictory = results.outcome === 'VICTORY';

  useEffect(() => {
    let isMounted = true;
    const saveMatchRecord = async (): Promise<void> => {
      try {
        const repo = new GameHistoryRepository();
        const existing = await repo.getGameHistoryById(results.matchId);
        if (!existing) {
          await repo.createGameHistory({
            id: results.matchId,
            tournamentId: results.matchId,
            playerId: 'player-local',
            playerNickname: settings.playerNickname || 'LaserStriker',
            startedAt: Date.now() - results.durationSeconds * 1000,
            endedAt: Date.now(),
            duration: results.durationSeconds,
            score: results.score,
            successfulTags: results.tagsHit,
            attemptedTags: results.tagsHit + results.tagsMissed,
            accuracy: results.accuracy,
            result: results.outcome,
          });
        }
        if (isMounted) {
          setIsSaved(true);
        }
      } catch (err) {
        if (isMounted) {
          setSaveError(err instanceof Error ? err.message : 'Storage warning');
        }
      }
    };

    void saveMatchRecord();
    return () => {
      isMounted = false;
    };
  }, [results, settings.playerNickname]);

  return (
    <ScreenContainer scrollable={true}>
      <View style={[styles.layout, isLandscape && styles.layoutLandscape]}>
        {/* Left Side: Outcome Banner & Main Score */}
        <View style={[styles.heroCardContainer, isLandscape && styles.heroCardLandscape]}>
          <Card
            style={styles.heroCard}
            variant={isVictory ? 'glow' : 'danger'}
            highlighted={isVictory}
          >
            <View style={styles.outcomeHeader}>
              <Text style={styles.outcomeEmoji}>{isVictory ? '🏆' : '💀'}</Text>
              <Text
                style={[styles.outcomeTitle, isVictory ? styles.victoryTitle : styles.defeatTitle]}
              >
                {results.outcome}
              </Text>
              <Text style={styles.outcomeSubtitle}>
                {isVictory
                  ? 'ARENA CHAMPION · TARGETS NEUTRALIZED'
                  : 'ARENA DEFEAT · MISSION FAILED'}
              </Text>
            </View>

            <View style={styles.scoreDisplay}>
              <Text style={styles.scoreLabel}>TOTAL COMBAT SCORE</Text>
              <Text style={styles.scoreNumber}>{results.score.toLocaleString()}</Text>
            </View>

            <View style={styles.winnerPodium}>
              <Text style={styles.winnerLabel}>TOURNAMENT WINNER</Text>
              <View style={styles.winnerRow}>
                <Text style={styles.winnerName}>{results.winnerName}</Text>
                <Badge
                  label={`RANK #${results.playerRank} OF ${results.totalPlayers}`}
                  variant={results.playerRank === 1 ? 'success' : 'purple'}
                  size="sm"
                />
              </View>
            </View>

            {/* Persistence Status Badge */}
            <View style={styles.archiveBadgeContainer}>
              {isSaved && <Badge label="ARCHIVED TO SQLITE" variant="success" size="sm" />}
              {saveError && <Badge label="OFFLINE LOG" variant="neutral" size="sm" />}
            </View>
          </Card>
        </View>

        {/* Right Side: Detailed Metrics & Navigation Actions */}
        <View style={[styles.metricsContainer, isLandscape && styles.metricsLandscape]}>
          <Text style={styles.sectionHeader}>COMBAT TELEMETRY</Text>

          <View style={styles.metricsGrid}>
            <Card style={styles.metricCard}>
              <Text style={styles.metricLabel}>VIRTUAL TAGS</Text>
              <Text style={styles.metricValue}>{results.tagsHit}</Text>
              <Text style={styles.metricSub}>{results.tagsMissed} missed</Text>
            </Card>

            <Card style={styles.metricCard}>
              <Text style={styles.metricLabel}>LASER ACCURACY</Text>
              <Text style={styles.metricValue}>{results.accuracy}%</Text>
              <Text style={styles.metricSub}>target lock-on</Text>
            </Card>

            <Card style={styles.metricCard}>
              <Text style={styles.metricLabel}>MATCH DURATION</Text>
              <Text style={styles.metricValue}>{formatDuration(results.durationSeconds)}</Text>
              <Text style={styles.metricSub}>elapsed time</Text>
            </Card>

            <Card style={styles.metricCard}>
              <Text style={styles.metricLabel}>ARENA RANKING</Text>
              <Text style={styles.metricValue}>#{results.playerRank}</Text>
              <Text style={styles.metricSub}>of {results.totalPlayers} players</Text>
            </Card>
          </View>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <Button
              title="PLAY AGAIN"
              variant="primary"
              size="lg"
              fullWidth={true}
              onPress={() => navigation.navigate('BluetoothLobby', { mode: 'host' })}
              style={styles.actionButton}
            />

            <Button
              title="VIEW MATCH HISTORY"
              variant="outline"
              size="md"
              fullWidth={true}
              onPress={() => navigation.navigate('GameHistory')}
              style={styles.actionButton}
            />

            <Button
              title="RETURN TO HOME"
              variant="ghost"
              size="md"
              fullWidth={true}
              onPress={() => navigation.navigate('Home')}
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
    alignItems: 'center',
  },
  heroCardContainer: {
    marginBottom: 16,
  },
  heroCardLandscape: {
    flex: 1,
    marginBottom: 0,
  },
  heroCard: {
    padding: 24,
    alignItems: 'center',
  },
  outcomeHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  outcomeEmoji: {
    fontSize: 48,
    marginBottom: 6,
  },
  outcomeTitle: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 3,
  },
  victoryTitle: {
    color: COLORS.primaryLight,
  },
  defeatTitle: {
    color: COLORS.danger,
  },
  outcomeSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 1.5,
    marginTop: 4,
  },
  scoreDisplay: {
    alignItems: 'center',
    marginVertical: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: COLORS.surfaceHighlight,
    borderRadius: 8,
    width: '100%',
  },
  scoreLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1.2,
  },
  scoreNumber: {
    fontSize: 38,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  winnerPodium: {
    width: '100%',
    marginTop: 8,
  },
  winnerLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1,
    marginBottom: 4,
  },
  winnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  winnerName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  archiveBadgeContainer: {
    marginTop: 14,
  },
  metricsContainer: {
    flex: 1,
  },
  metricsLandscape: {
    flex: 1.2,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    minWidth: '45%',
    padding: 12,
    marginVertical: 0,
  },
  metricLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 0.8,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 4,
  },
  metricSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  actions: {
    marginTop: 4,
  },
  actionButton: {
    marginBottom: 10,
  },
});
