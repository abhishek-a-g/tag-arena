import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { COLORS } from '../theme/colors';
import { GameHistoryRepository } from '../database/GameHistoryRepository';
import type { GameHistoryScreenProps } from '../types/navigation';
import type { GameHistoryRecord, CareerStatistics, MatchResult } from '../database/types';

export function GameHistoryScreen({ navigation }: GameHistoryScreenProps): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [records, setRecords] = useState<GameHistoryRecord[]>([]);
  const [stats, setStats] = useState<CareerStatistics>({
    totalMatches: 0,
    victories: 0,
    defeats: 0,
    draws: 0,
    winRate: 0,
    highScore: 0,
    totalTags: 0,
    averageAccuracy: 0,
  });

  const [filter, setFilter] = useState<'ALL' | 'VICTORY' | 'DEFEAT'>('ALL');
  const [selectedMatch, setSelectedMatch] = useState<GameHistoryRecord | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const repo = React.useMemo(() => new GameHistoryRepository(), []);

  useEffect(() => {
    let isMounted = true;
    const filterResult = filter === 'ALL' ? undefined : (filter as MatchResult);

    Promise.all([repo.getGameHistory({ result: filterResult }), repo.getCareerStatistics()])
      .then(([fetchedRecords, fetchedStats]) => {
        if (isMounted) {
          setRecords(fetchedRecords);
          setStats(fetchedStats);
          setIsLoading(false);
        }
      })
      .catch(err => {
        if (isMounted) {
          setErrorMessage(err instanceof Error ? err.message : 'Failed to load SQLite records');
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [repo, filter, refreshTrigger]);

  const handleClearHistory = async (): Promise<void> => {
    try {
      setIsLoading(true);
      await repo.deleteAllGameHistory();
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to clear history');
      setIsLoading(false);
    }
  };

  const handleDeleteRecord = async (id: string): Promise<void> => {
    try {
      setIsLoading(true);
      await repo.deleteGameHistory(id);
      setSelectedMatch(null);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to delete record');
      setIsLoading(false);
    }
  };

  const handleSeedSampleData = async (): Promise<void> => {
    try {
      setIsLoading(true);
      const now = Date.now();
      const samples = [
        {
          id: `match-sample-1`,
          tournamentId: 'arena-tourney-1',
          playerId: 'player-local',
          playerNickname: 'LaserStriker',
          startedAt: now - 3600000,
          endedAt: now - 3540000,
          duration: 60,
          score: 950,
          successfulTags: 8,
          attemptedTags: 9,
          accuracy: 89,
          result: 'VICTORY' as const,
        },
        {
          id: `match-sample-2`,
          tournamentId: 'arena-tourney-2',
          playerId: 'player-local',
          playerNickname: 'LaserStriker',
          startedAt: now - 86400000,
          endedAt: now - 86280000,
          duration: 120,
          score: 400,
          successfulTags: 4,
          attemptedTags: 8,
          accuracy: 50,
          result: 'DEFEAT' as const,
        },
        {
          id: `match-sample-3`,
          tournamentId: 'arena-tourney-3',
          playerId: 'player-local',
          playerNickname: 'LaserStriker',
          startedAt: now - 172800000,
          endedAt: now - 172740000,
          duration: 60,
          score: 1100,
          successfulTags: 10,
          attemptedTags: 11,
          accuracy: 91,
          result: 'VICTORY' as const,
        },
      ];

      for (const sample of samples) {
        await repo.createGameHistory(sample);
      }
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to seed sample data');
      setIsLoading(false);
    }
  };

  const formatDate = (epochMs: number): string => {
    const d = new Date(epochMs);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <ScreenContainer
      title="MATCH HISTORY"
      subtitle="SQLITE PERSISTENT ARCHIVE"
      onBack={() => navigation.navigate('Home')}
      scrollable={true}
    >
      <View style={[styles.layout, isLandscape && styles.layoutLandscape]}>
        {/* Left Column (or Top): Career Statistics & Filters */}
        <View style={[styles.sidebar, isLandscape && styles.sidebarLandscape]}>
          <Card style={styles.summaryCard} highlighted={true}>
            <Text style={styles.summaryTitle}>CAREER STATISTICS (SQLITE)</Text>
            <View style={styles.summaryStatsRow}>
              <View style={styles.summaryStatItem}>
                <Text style={styles.statLabel}>MATCHES</Text>
                <Text style={styles.statValue}>{stats.totalMatches}</Text>
              </View>
              <View style={styles.summaryStatItem}>
                <Text style={styles.statLabel}>VICTORIES</Text>
                <Text style={[styles.statValue, styles.victoryText]}>{stats.victories}</Text>
              </View>
              <View style={styles.summaryStatItem}>
                <Text style={styles.statLabel}>WIN RATE</Text>
                <Text style={styles.statValue}>{stats.winRate}%</Text>
              </View>
              <View style={styles.summaryStatItem}>
                <Text style={styles.statLabel}>HIGH SCORE</Text>
                <Text style={[styles.statValue, styles.accentText]}>{stats.highScore}</Text>
              </View>
            </View>
          </Card>

          {/* Filter Pills */}
          <View style={styles.filterRow}>
            {(['ALL', 'VICTORY', 'DEFEAT'] as const).map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.filterTab, filter === tab && styles.filterTabActive]}
                onPress={() => setFilter(tab)}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterText, filter === tab && styles.filterTextActive]}>
                  {tab}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Persistence Actions */}
          <View style={styles.persistenceActions}>
            {records.length > 0 ? (
              <Button
                title="CLEAR SQLITE HISTORY"
                variant="danger"
                size="sm"
                onPress={handleClearHistory}
                style={styles.actionBtn}
              />
            ) : (
              <Button
                title="SEED SAMPLE RECORDS"
                variant="outline"
                size="sm"
                onPress={handleSeedSampleData}
                style={styles.actionBtn}
              />
            )}
          </View>

          {errorMessage && (
            <Card style={styles.errorCard} variant="danger">
              <Text style={styles.errorText}>{errorMessage}</Text>
            </Card>
          )}
        </View>

        {/* Right Column: Match List */}
        <View style={[styles.matchList, isLandscape && styles.matchListLandscape]}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>READING SQLITE DATABASE...</Text>
            </View>
          ) : records.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>📂</Text>
              <Text style={styles.emptyText}>NO SQLITE RECORDS FOUND</Text>
              <Text style={styles.emptySub}>
                {stats.totalMatches === 0
                  ? 'Complete matches in the arena to permanently record your match history.'
                  : 'No matches match the selected filter criteria.'}
              </Text>
            </Card>
          ) : (
            records.map(match => (
              <TouchableOpacity
                key={match.id}
                onPress={() => setSelectedMatch(match)}
                activeOpacity={0.8}
              >
                <Card
                  style={styles.matchCard}
                  variant={match.result === 'VICTORY' ? 'default' : 'danger'}
                  highlighted={match.result === 'VICTORY'}
                >
                  <View style={styles.matchCardHeader}>
                    <View style={styles.matchLocation}>
                      <Text style={styles.arenaName}>{match.playerNickname}</Text>
                      <Text style={styles.matchDate}>{formatDate(match.createdAt)}</Text>
                    </View>
                    <Badge
                      label={match.result}
                      variant={match.result === 'VICTORY' ? 'success' : 'danger'}
                      size="sm"
                    />
                  </View>

                  <View style={styles.matchCardStats}>
                    <View style={styles.statColumn}>
                      <Text style={styles.subStatLabel}>SCORE</Text>
                      <Text style={styles.subStatValue}>{match.score}</Text>
                    </View>
                    <View style={styles.statColumn}>
                      <Text style={styles.subStatLabel}>TAGS</Text>
                      <Text style={styles.subStatValue}>
                        {match.successfulTags} / {match.attemptedTags}
                      </Text>
                    </View>
                    <View style={styles.statColumn}>
                      <Text style={styles.subStatLabel}>ACCURACY</Text>
                      <Text style={styles.subStatValue}>{match.accuracy}%</Text>
                    </View>
                    <View style={styles.statColumn}>
                      <Text style={styles.subStatLabel}>DURATION</Text>
                      <Text style={styles.subStatValue}>{match.duration}s</Text>
                    </View>
                  </View>

                  <Text style={styles.detailsPrompt}>VIEW SQLITE TELEMETRY ›</Text>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </View>
      </View>

      {/* Match Details Modal */}
      <Modal visible={!!selectedMatch} transparent={true} animationType="fade">
        <View style={styles.modalBackdrop}>
          {selectedMatch && (
            <Card style={styles.modalCard} highlighted={true}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>MATCH DETAILS</Text>
                <Badge
                  label={selectedMatch.result}
                  variant={selectedMatch.result === 'VICTORY' ? 'success' : 'danger'}
                  size="sm"
                />
              </View>
              <Text style={styles.modalTimestamp}>{formatDate(selectedMatch.createdAt)}</Text>

              <View style={styles.modalGrid}>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>OPERATOR</Text>
                  <Text style={styles.modalStatValue}>{selectedMatch.playerNickname}</Text>
                </View>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>FINAL SCORE</Text>
                  <Text style={styles.modalStatValue}>{selectedMatch.score}</Text>
                </View>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>TAGS HIT</Text>
                  <Text style={styles.modalStatValue}>
                    {selectedMatch.successfulTags} / {selectedMatch.attemptedTags}
                  </Text>
                </View>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>ACCURACY</Text>
                  <Text style={styles.modalStatValue}>{selectedMatch.accuracy}%</Text>
                </View>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>DURATION</Text>
                  <Text style={styles.modalStatValue}>{selectedMatch.duration}s</Text>
                </View>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>RECORD ID</Text>
                  <Text style={styles.recordIdText}>{selectedMatch.id.slice(0, 12)}...</Text>
                </View>
              </View>

              <View style={styles.modalActions}>
                <Button
                  title="DELETE RECORD"
                  variant="danger"
                  size="sm"
                  onPress={() => handleDeleteRecord(selectedMatch.id)}
                  style={styles.deleteRecordBtn}
                />
                <Button
                  title="CLOSE"
                  variant="primary"
                  size="sm"
                  onPress={() => setSelectedMatch(null)}
                  style={styles.closeModalBtn}
                />
              </View>
            </Card>
          )}
        </View>
      </Modal>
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
  sidebar: {
    marginBottom: 16,
  },
  sidebarLandscape: {
    flex: 1,
    marginBottom: 0,
  },
  summaryCard: {
    padding: 16,
  },
  summaryTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryStatItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 0.8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  victoryText: {
    color: COLORS.primary,
  },
  accentText: {
    color: COLORS.accent,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterTabActive: {
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
  },
  filterTextActive: {
    color: COLORS.primary,
  },
  persistenceActions: {
    marginTop: 10,
  },
  actionBtn: {
    marginBottom: 6,
  },
  errorCard: {
    marginTop: 8,
    padding: 10,
  },
  errorText: {
    fontSize: 11,
    color: COLORS.danger,
    textAlign: 'center',
  },
  matchList: {
    flex: 1,
  },
  matchListLandscape: {
    flex: 1.3,
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 1.2,
    marginTop: 12,
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 1,
  },
  emptySub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
  matchCard: {
    padding: 14,
    marginVertical: 6,
  },
  matchCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  matchLocation: {
    flex: 1,
  },
  arenaName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 0.8,
  },
  matchDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  matchCardStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  statColumn: {
    alignItems: 'center',
  },
  subStatLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.6,
  },
  subStatValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  detailsPrompt: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 1,
    marginTop: 8,
    textAlign: 'right',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: 1.2,
  },
  modalTimestamp: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 16,
  },
  modalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    backgroundColor: COLORS.surfaceHighlight,
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  modalGridItem: {
    width: '45%',
  },
  modalStatValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
  recordIdText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  deleteRecordBtn: {
    flex: 1,
  },
  closeModalBtn: {
    flex: 1,
  },
});
