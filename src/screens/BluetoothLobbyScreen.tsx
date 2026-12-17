import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, useWindowDimensions } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { COLORS } from '../theme/colors';
import { useSettings } from '../context/SettingsContext';
import type { BluetoothLobbyScreenProps } from '../types/navigation';
import type { LobbyMode, LobbyPlayer, ConnectionStatus } from '../types/lobby';

const INITIAL_MOCK_PLAYERS: LobbyPlayer[] = [
  {
    id: 'p-1',
    name: 'LaserStriker (You)',
    isHost: true,
    isReady: true,
    pingMs: 14,
    avatarSeed: 'alpha',
  },
  {
    id: 'p-2',
    name: 'ApexViper',
    isHost: false,
    isReady: true,
    pingMs: 28,
    avatarSeed: 'bravo',
  },
  {
    id: 'p-3',
    name: 'ShadowGhost',
    isHost: false,
    isReady: false,
    pingMs: 42,
    avatarSeed: 'charlie',
  },
];

export function BluetoothLobbyScreen({
  navigation,
  route,
}: BluetoothLobbyScreenProps): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const { settings } = useSettings();

  const initialMode = route.params?.mode || 'host';
  const [mode, setMode] = useState<LobbyMode>(initialMode);
  const [isReady, setIsReady] = useState<boolean>(true);
  const [players, setPlayers] = useState<LobbyPlayer[]>(() => {
    return INITIAL_MOCK_PLAYERS.map(p =>
      p.id === 'p-1'
        ? { ...p, name: `${settings.playerNickname} (You)`, isHost: mode === 'host' }
        : p
    );
  });
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('CONNECTED');

  const isHost = mode === 'host';
  const readyCount = players.filter(p => p.isReady).length;
  const canStartTournament = isHost && readyCount >= 2;

  const handleToggleReady = (): void => {
    const nextReady = !isReady;
    setIsReady(nextReady);
    setPlayers(prev => prev.map(p => (p.id === 'p-1' ? { ...p, isReady: nextReady } : p)));
  };

  const handleModeChange = (newMode: LobbyMode): void => {
    setMode(newMode);
    setConnectionStatus(newMode === 'host' ? 'ADVERTISING' : 'SCANNING');
    setPlayers(prev => prev.map(p => (p.id === 'p-1' ? { ...p, isHost: newMode === 'host' } : p)));
    // Simulate connection lock-in after 1s
    setTimeout(() => {
      setConnectionStatus('CONNECTED');
    }, 1000);
  };

  const handleSimulateAddPlayer = (): void => {
    if (players.length >= settings.maxPlayers) return;
    const newId = `p-${Date.now()}`;
    const names = ['NovaPhantom', 'BlazeRanger', 'CyberWolf', 'VortexPulse'];
    const randomName = names[Math.floor(Math.random() * names.length)];
    const newPlayer: LobbyPlayer = {
      id: newId,
      name: `${randomName}_${Math.floor(Math.random() * 90 + 10)}`,
      isHost: false,
      isReady: true,
      pingMs: Math.floor(Math.random() * 30 + 15),
      avatarSeed: newId,
    };
    setPlayers(prev => [...prev, newPlayer]);
  };

  return (
    <ScreenContainer
      title="BLE MULTIPLAYER LOBBY"
      subtitle="BLUETOOTH PEER-TO-PEER MESH"
      onBack={() => navigation.navigate('Home')}
      scrollable={true}
    >
      <View style={[styles.layout, isLandscape && styles.layoutLandscape]}>
        {/* Left Column: Lobby Status & Mode Switch */}
        <View style={[styles.leftColumn, isLandscape && styles.leftColumnLandscape]}>
          {/* Mode Selector */}
          <Card style={styles.modeCard}>
            <Text style={styles.cardHeaderLabel}>LOBBY ROLE</Text>
            <View style={styles.modeButtonRow}>
              <TouchableOpacity
                style={[styles.modeTab, isHost && styles.modeTabActive]}
                onPress={() => handleModeChange('host')}
                activeOpacity={0.8}
              >
                <Text style={[styles.modeTabText, isHost && styles.modeTabTextActive]}>
                  HOST ARENA
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeTab, !isHost && styles.modeTabActive]}
                onPress={() => handleModeChange('join')}
                activeOpacity={0.8}
              >
                <Text style={[styles.modeTabText, !isHost && styles.modeTabTextActive]}>
                  JOIN ARENA
                </Text>
              </TouchableOpacity>
            </View>
          </Card>

          {/* Connection Status Card */}
          <Card style={styles.statusCard} highlighted={true}>
            <View style={styles.statusRow}>
              <View>
                <Text style={styles.cardHeaderLabel}>BLE RADIO STATE</Text>
                <Text style={styles.statusValue}>{connectionStatus}</Text>
              </View>
              <Badge
                label={connectionStatus}
                variant={connectionStatus === 'CONNECTED' ? 'success' : 'warning'}
                size="md"
              />
            </View>

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>CONNECTED</Text>
                <Text style={styles.metaValue}>
                  {players.length} / {settings.maxPlayers}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>READY</Text>
                <Text style={styles.metaValue}>
                  {readyCount} / {players.length}
                </Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>DURATION</Text>
                <Text style={styles.metaValue}>{settings.gameDurationSeconds}s</Text>
              </View>
            </View>
          </Card>

          {/* Action Buttons */}
          <View style={styles.actionButtonGroup}>
            <Button
              title={isReady ? 'CANCEL READY' : 'SET READY'}
              variant={isReady ? 'outline' : 'success'}
              size="md"
              fullWidth={true}
              onPress={handleToggleReady}
              style={styles.lobbyButton}
            />

            {isHost ? (
              <Button
                title={canStartTournament ? 'START TOURNAMENT' : 'WAITING FOR PLAYERS...'}
                variant="primary"
                size="lg"
                fullWidth={true}
                disabled={!canStartTournament}
                onPress={() =>
                  navigation.navigate('Game', {
                    matchDuration: settings.gameDurationSeconds,
                    maxPlayers: settings.maxPlayers,
                  })
                }
                style={styles.lobbyButton}
              />
            ) : (
              <Card style={styles.clientNoticeCard}>
                <Text style={styles.clientNoticeText}>
                  Waiting for the Tournament Host to initiate the match...
                </Text>
              </Card>
            )}

            <Button
              title="+ SIMULATE NEARBY BLE PLAYER"
              variant="ghost"
              size="sm"
              onPress={handleSimulateAddPlayer}
              disabled={players.length >= settings.maxPlayers}
              style={styles.simulateButton}
            />
          </View>
        </View>

        {/* Right Column: Player Roster */}
        <View style={[styles.rightColumn, isLandscape && styles.rightColumnLandscape]}>
          <View style={styles.rosterHeader}>
            <Text style={styles.rosterTitle}>NEARBY ARENA PLAYERS</Text>
            <Badge label={`${players.length} DETECTED`} variant="purple" size="sm" />
          </View>

          {players.map(player => (
            <Card key={player.id} style={styles.playerCard} highlighted={player.id === 'p-1'}>
              <View style={styles.playerRow}>
                <View style={styles.playerAvatar}>
                  <Text style={styles.avatarEmoji}>{player.isHost ? '👑' : '⚡'}</Text>
                </View>

                <View style={styles.playerInfo}>
                  <View style={styles.playerNameRow}>
                    <Text style={[styles.playerName, player.id === 'p-1' && styles.selfPlayerName]}>
                      {player.name}
                    </Text>
                    {player.isHost && (
                      <Badge label="HOST" variant="purple" size="sm" style={styles.badgeMargin} />
                    )}
                  </View>
                  <Text style={styles.playerPing}>{player.pingMs}ms latency · BLE RSSI -54dBm</Text>
                </View>

                <Badge
                  label={player.isReady ? 'READY' : 'WAITING'}
                  variant={player.isReady ? 'success' : 'warning'}
                  size="sm"
                />
              </View>
            </Card>
          ))}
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
  leftColumn: {
    marginBottom: 16,
  },
  leftColumnLandscape: {
    flex: 1,
    marginBottom: 0,
  },
  rightColumn: {
    flex: 1,
  },
  rightColumnLandscape: {
    flex: 1.2,
  },
  modeCard: {
    padding: 12,
  },
  cardHeaderLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  modeButtonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.surfaceHighlight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeTabActive: {
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
    borderColor: COLORS.primary,
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 1,
  },
  modeTabTextActive: {
    color: COLORS.primary,
  },
  statusCard: {
    marginTop: 8,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 1,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaItem: {
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.8,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
  actionButtonGroup: {
    marginTop: 12,
  },
  lobbyButton: {
    marginBottom: 10,
  },
  clientNoticeCard: {
    padding: 12,
    alignItems: 'center',
    backgroundColor: COLORS.surfaceHighlight,
    marginBottom: 10,
  },
  clientNoticeText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  simulateButton: {
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rosterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  rosterTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1.5,
  },
  playerCard: {
    padding: 12,
    marginVertical: 4,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playerAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surfaceHighlight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarEmoji: {
    fontSize: 18,
  },
  playerInfo: {
    flex: 1,
  },
  playerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  playerName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  selfPlayerName: {
    color: COLORS.primary,
  },
  badgeMargin: {
    marginLeft: 6,
  },
  playerPing: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
