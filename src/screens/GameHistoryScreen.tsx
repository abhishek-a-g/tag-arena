import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Modal, useWindowDimensions } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { COLORS } from '../theme/colors';
import type { GameHistoryScreenProps } from '../types/navigation';
import type { HistoricalMatchItem } from '../types/game';

const INITIAL_MOCK_HISTORY: HistoricalMatchItem[] = [
  {
    id: 'h-1',
    date: '2026-12-16 19:42',
    durationSeconds: 60,
    score: 950,
    outcome: 'VICTORY',
    tagsHit: 8,
    accuracy: 88,
    opponentCount: 3,
    arenaName: 'Sector 7 Courtyard',
  },
  {
    id: 'h-2',
    date: '2026-12-16 18:15',
    durationSeconds: 120,
    score: 400,
    outcome: 'DEFEAT',
    tagsHit: 4,
    accuracy: 52,
    opponentCount: 5,
    arenaName: 'Hangar Bay B',
  },
  {
    id: 'h-3',
    date: '2026-12-15 21:04',
    durationSeconds: 60,
    score: 1100,
    outcome: 'VICTORY',
    tagsHit: 10,
    accuracy: 91,
    opponentCount: 2,
    arenaName: 'Cyber Lab Corridor',
  },
  {
    id: 'h-4',
    date: '2026-12-14 15:30',
    durationSeconds: 180,
    score: 650,
    outcome: 'VICTORY',
    tagsHit: 6,
    accuracy: 75,
    opponentCount: 7,
    arenaName: 'Rooftop Helipad',
  },
];

export function GameHistoryScreen({ navigation }: GameHistoryScreenProps): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [history, setHistory] = useState<HistoricalMatchItem[]>(INITIAL_MOCK_HISTORY);
  const [filter, setFilter] = useState<'ALL' | 'VICTORY' | 'DEFEAT'>('ALL');
  const [selectedMatch, setSelectedMatch] = useState<HistoricalMatchItem | null>(null);

  const filteredHistory = history.filter(item => {
    if (filter === 'ALL') return true;
    return item.outcome === filter;
  });

  const totalWins = history.filter(h => h.outcome === 'VICTORY').length;
  const winRate = history.length > 0 ? Math.round((totalWins / history.length) * 100) : 0;

  const handleClearHistory = (): void => {
    setHistory([]);
  };

  const handleResetHistory = (): void => {
    setHistory(INITIAL_MOCK_HISTORY);
  };

  return (
    <ScreenContainer
      title="MATCH HISTORY"
      subtitle="TACTICAL COMBAT ARCHIVE"
      onBack={() => navigation.navigate('Home')}
      scrollable={true}
    >
      <View style={[styles.layout, isLandscape && styles.layoutLandscape]}>
        {/* Left Column (or Top): Summary Card & Filters */}
        <View style={[styles.sidebar, isLandscape && styles.sidebarLandscape]}>
          <Card style={styles.summaryCard} highlighted={true}>
            <Text style={styles.summaryTitle}>CAREER TOTALS</Text>
            <View style={styles.summaryStatsRow}>
              <View style={styles.summaryStatItem}>
                <Text style={styles.statLabel}>MATCHES</Text>
                <Text style={styles.statValue}>{history.length}</Text>
              </View>
              <View style={styles.summaryStatItem}>
                <Text style={styles.statLabel}>VICTORIES</Text>
                <Text style={[styles.statValue, styles.victoryText]}>{totalWins}</Text>
              </View>
              <View style={styles.summaryStatItem}>
                <Text style={styles.statLabel}>WIN RATE</Text>
                <Text style={styles.statValue}>{winRate}%</Text>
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

          {history.length > 0 ? (
            <Button
              title="CLEAR LOGS"
              variant="ghost"
              size="sm"
              onPress={handleClearHistory}
              style={styles.clearButton}
            />
          ) : (
            <Button
              title="RELOAD SAMPLE DATA"
              variant="outline"
              size="sm"
              onPress={handleResetHistory}
              style={styles.clearButton}
            />
          )}
        </View>

        {/* Right Column: Match List */}
        <View style={[styles.matchList, isLandscape && styles.matchListLandscape]}>
          {filteredHistory.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>📂</Text>
              <Text style={styles.emptyText}>NO COMBAT RECORDS FOUND</Text>
              <Text style={styles.emptySub}>
                {history.length === 0
                  ? 'Complete matches in the arena to record your statistics.'
                  : 'No matches match the selected filter.'}
              </Text>
            </Card>
          ) : (
            filteredHistory.map(match => (
              <TouchableOpacity
                key={match.id}
                onPress={() => setSelectedMatch(match)}
                activeOpacity={0.8}
              >
                <Card
                  style={styles.matchCard}
                  variant={match.outcome === 'VICTORY' ? 'default' : 'danger'}
                  highlighted={match.outcome === 'VICTORY'}
                >
                  <View style={styles.matchCardHeader}>
                    <View style={styles.matchLocation}>
                      <Text style={styles.arenaName}>{match.arenaName}</Text>
                      <Text style={styles.matchDate}>{match.date}</Text>
                    </View>
                    <Badge
                      label={match.outcome}
                      variant={match.outcome === 'VICTORY' ? 'success' : 'danger'}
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
                      <Text style={styles.subStatValue}>{match.tagsHit}</Text>
                    </View>
                    <View style={styles.statColumn}>
                      <Text style={styles.subStatLabel}>ACCURACY</Text>
                      <Text style={styles.subStatValue}>{match.accuracy}%</Text>
                    </View>
                    <View style={styles.statColumn}>
                      <Text style={styles.subStatLabel}>DURATION</Text>
                      <Text style={styles.subStatValue}>{match.durationSeconds}s</Text>
                    </View>
                  </View>

                  <Text style={styles.detailsPrompt}>TAP TO VIEW TELEMETRY ›</Text>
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
                <Text style={styles.modalTitle}>{selectedMatch.arenaName}</Text>
                <Badge
                  label={selectedMatch.outcome}
                  variant={selectedMatch.outcome === 'VICTORY' ? 'success' : 'danger'}
                  size="sm"
                />
              </View>
              <Text style={styles.modalTimestamp}>{selectedMatch.date}</Text>

              <View style={styles.modalGrid}>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>FINAL SCORE</Text>
                  <Text style={styles.modalStatValue}>{selectedMatch.score}</Text>
                </View>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>TAGS HIT</Text>
                  <Text style={styles.modalStatValue}>{selectedMatch.tagsHit}</Text>
                </View>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>ACCURACY</Text>
                  <Text style={styles.modalStatValue}>{selectedMatch.accuracy}%</Text>
                </View>
                <View style={styles.modalGridItem}>
                  <Text style={styles.statLabel}>OPPONENTS</Text>
                  <Text style={styles.modalStatValue}>{selectedMatch.opponentCount}</Text>
                </View>
              </View>

              <Button
                title="CLOSE DETAILS"
                variant="primary"
                size="md"
                fullWidth={true}
                onPress={() => setSelectedMatch(null)}
                style={styles.modalCloseButton}
              />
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
    fontSize: 11,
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
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 0.8,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  victoryText: {
    color: COLORS.primary,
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
  clearButton: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  matchList: {
    flex: 1,
  },
  matchListLandscape: {
    flex: 1.3,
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
    fontSize: 14,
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
    marginBottom: 20,
  },
  modalGridItem: {
    width: '45%',
  },
  modalStatValue: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
  },
  modalCloseButton: {
    marginTop: 4,
  },
});
