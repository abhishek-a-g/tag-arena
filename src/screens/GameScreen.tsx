import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Modal, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView } from 'expo-camera';
import { Reticle } from '../components/Reticle';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { CameraFallbackView } from '../components/CameraFallbackView';
import { COLORS } from '../theme/colors';
import { useSettings } from '../context/SettingsContext';
import { useArenaCamera } from '../services/camera/useArenaCamera';
import { formatTimer, determineOutcome } from '../core/utils';
import { feedback } from '../services/feedback/FeedbackService';
import { BluetoothManager } from '../bluetooth/BluetoothManager';
import type { GameScreenProps } from '../types/navigation';
import type { TargetItem, GameResultData } from '../types/game';

export function GameScreen({ navigation, route }: GameScreenProps): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const { settings } = useSettings();
  const camera = useArenaCamera();

  const totalDuration = route.params?.matchDuration || settings.gameDurationSeconds || 60;

  // Game flow states
  const [countdown, setCountdown] = useState<number>(3); // 3, 2, 1, 0 (active)
  const [timeLeft, setTimeLeft] = useState<number>(totalDuration);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showEndConfirmation, setShowEndConfirmation] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [tagsHit, setTagsHit] = useState<number>(0);
  const [shotsFired, setShotsFired] = useState<number>(0);
  const [hitFeedback, setHitFeedback] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState<boolean>(false);

  // Simulated target (operates independently of optical human detection)
  const [activeTarget, setActiveTarget] = useState<TargetItem>({
    id: 't-1',
    xPercent: 45,
    yPercent: 40,
    points: 100,
    type: 'standard',
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-request camera permission on screen mount if undetermined
  useEffect(() => {
    if (camera.permissionState === 'undetermined') {
      void camera.requestPermission();
    }
  }, [camera]);

  // Pre-match countdown effect
  useEffect(() => {
    // Only count down once camera is ready or running in simulator fallback
    const isReadyForCombat =
      camera.isSimulatorFallback || (camera.permissionState === 'granted' && camera.isReady);

    if (isReadyForCombat && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            feedback.onMatchStart();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => {
        clearTimeout(timer);
      };
    }
    return undefined;
  }, [countdown, camera.isSimulatorFallback, camera.permissionState, camera.isReady]);

  // Match end handler
  const handleEndGame = useCallback((): void => {
    if (timerRef.current) clearInterval(timerRef.current);

    const accuracy = shotsFired > 0 ? Math.min(100, Math.round((tagsHit / shotsFired) * 100)) : 100;
    const outcome = determineOutcome(score);
    feedback.onMatchCompleted(outcome === 'VICTORY');

    const results: GameResultData = {
      matchId: route.params?.matchId || `match-${Date.now()}`,
      date: new Date().toISOString(),
      durationSeconds: totalDuration - timeLeft,
      score,
      tagsHit,
      tagsMissed: Math.max(0, shotsFired - tagsHit),
      accuracy,
      outcome,
      winnerName: outcome === 'VICTORY' ? settings.playerNickname : 'Competitor',
      playerRank: outcome === 'VICTORY' ? 1 : 2,
      totalPlayers: route.params?.maxPlayers || settings.maxPlayers || 4,
    };

    navigation.replace('GameResults', { results });
  }, [
    shotsFired,
    tagsHit,
    score,
    totalDuration,
    timeLeft,
    settings.playerNickname,
    route.params?.maxPlayers,
    route.params?.matchId,
    settings.maxPlayers,
    navigation,
  ]);

  // Match timer loop
  useEffect(() => {
    if (countdown === 0 && !isPaused && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            handleEndGame();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
    return undefined;
  }, [countdown, isPaused, timeLeft, handleEndGame]);

  const respawnTarget = (): void => {
    const minX = 15;
    const maxX = 75;
    const minY = 20;
    const maxY = 70;
    const types: ('standard' | 'bonus' | 'hazard')[] = ['standard', 'standard', 'bonus'];
    const randomType = types[Math.floor(Math.random() * types.length)];
    const points = randomType === 'bonus' ? 250 : 100;

    setActiveTarget({
      id: `t-${Date.now()}`,
      xPercent: Math.floor(Math.random() * (maxX - minX) + minX),
      yPercent: Math.floor(Math.random() * (maxY - minY) + minY),
      points,
      type: randomType,
    });
  };

  const handleShootTarget = (target: TargetItem): void => {
    if (countdown > 0 || isPaused) return;

    setShotsFired(prev => prev + 1);
    setTagsHit(prev => prev + 1);
    setScore(prev => prev + target.points);
    setIsLocked(true);
    setHitFeedback(`+${target.points} TAG!`);
    feedback.onTagHit(target.type === 'bonus');

    // Transmit combat event over BLE if in connected tournament
    const ble = BluetoothManager.getInstance();
    if (ble.getConnection().getState() === 'CONNECTED') {
      void ble
        .sendTagEvent({
          eventId: `tag-${Date.now()}-${shotsFired + 1}`,
          sequenceNumber: shotsFired + 1,
          shooterId: 'player-local',
          targetId: target.id,
          targetType: target.type,
          timestamp: Date.now(),
        })
        .catch(() => {
          // Handled gracefully in offline or standalone modes
        });
    }

    setTimeout(() => {
      setIsLocked(false);
      setHitFeedback(null);
      respawnTarget();
    }, 450);
  };

  const handleShootBlank = (): void => {
    if (countdown > 0 || isPaused) return;
    setShotsFired(prev => prev + 1);
    setHitFeedback('MISS');
    feedback.onTagMiss();
    setTimeout(() => {
      setHitFeedback(null);
    }, 300);
  };

  // If permission is not granted and not in simulator mode, or if a mount error occurred, show fallback
  const isCameraBlocked =
    (camera.permissionState !== 'granted' && !camera.isSimulatorFallback) ||
    (camera.hasError && !camera.isSimulatorFallback);

  if (isCameraBlocked) {
    return (
      <CameraFallbackView
        permissionState={camera.permissionState}
        hasError={camera.hasError}
        errorMessage={camera.errorMessage}
        onRequestPermission={() => {
          void camera.requestPermission();
        }}
        onOpenSettings={() => {
          void camera.openSystemSettings();
        }}
        onEnableSimulator={camera.enableSimulatorFallback}
        onBack={() => navigation.navigate('BluetoothLobby')}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      {/* Viewport Layer: Live Rear Camera Preview OR Simulator Horizon Grid */}
      <View style={styles.viewportLayer}>
        {!camera.isSimulatorFallback ? (
          <CameraView
            style={styles.cameraView}
            facing="back"
            onCameraReady={camera.onCameraReady}
            onMountError={camera.onCameraMountError}
          />
        ) : (
          <View style={styles.simulatorBackground}>
            <View style={styles.gridOverlay}>
              <View style={styles.gridLineHorizontal} />
              <View style={styles.gridLineVertical} />
            </View>
          </View>
        )}

        {/* Transparent touch catcher for blank shot accuracy calculation */}
        <TouchableOpacity
          style={styles.touchCatcher}
          activeOpacity={1}
          onPress={handleShootBlank}
        />

        {/* Optical Sensor Active Telemetry Badge */}
        <View style={styles.cameraFeedBadge}>
          <View
            style={[
              styles.recordingDot,
              camera.isSimulatorFallback ? styles.dotSimulator : styles.dotActive,
            ]}
          />
          <Text style={styles.cameraFeedText}>
            {!camera.isSimulatorFallback
              ? 'LIVE SENSOR · REAR OPTICAL · 1080p 60FPS'
              : 'VIRTUAL SIMULATION · AR VIEWPORT ACTIVE'}
          </Text>
        </View>

        {/* Virtual Targeting Reticle */}
        <View style={styles.reticleAnchor}>
          <Reticle size={isLandscape ? 150 : 190} locked={isLocked} />
        </View>

        {/* Simulated Arena Target (Virtual interaction independent of human detection) */}
        {countdown === 0 && (
          <TouchableOpacity
            style={[
              styles.targetEntity,
              {
                left: `${activeTarget.xPercent}%`,
                top: `${activeTarget.yPercent}%`,
              },
            ]}
            onPress={() => handleShootTarget(activeTarget)}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.targetCore,
                activeTarget.type === 'bonus' ? styles.targetBonus : styles.targetStandard,
              ]}
            >
              <Text style={styles.targetIcon}>🎯</Text>
              <Text style={styles.targetScoreBadge}>+{activeTarget.points}</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Hit / Feedback Overlay */}
        {hitFeedback && (
          <View style={styles.feedbackContainer}>
            <Text
              style={[
                styles.feedbackText,
                hitFeedback.includes('TAG') ? styles.feedbackTag : styles.feedbackMiss,
              ]}
            >
              {hitFeedback}
            </Text>
          </View>
        )}
      </View>

      {/* Heads-Up Display (HUD) Overlays (Preserved across orientation shifts) */}
      <View
        style={[styles.hudOverlay, isLandscape && styles.hudOverlayLandscape]}
        pointerEvents="box-none"
      >
        {/* Top Bar */}
        <View style={styles.topHudBar}>
          <View style={styles.scoreHud}>
            <Text style={styles.hudLabel}>SCORE</Text>
            <Text style={styles.scoreValue}>{score.toLocaleString()}</Text>
          </View>

          <View style={styles.timerHud}>
            <Text style={styles.hudLabel}>MATCH TIME</Text>
            <Text style={[styles.timerValue, timeLeft <= 10 && styles.timerUrgent]}>
              {formatTimer(timeLeft)}
            </Text>
          </View>

          <View style={styles.topActions}>
            <Button
              title="PAUSE"
              variant="outline"
              size="sm"
              onPress={() => setIsPaused(true)}
              style={styles.headerButton}
              accessibilityLabel="Pause combat match"
            />
            <Button
              title="END"
              variant="danger"
              size="sm"
              onPress={() => setShowEndConfirmation(true)}
              style={styles.headerButton}
              accessibilityLabel="End combat match"
            />
          </View>
        </View>

        {/* Bottom HUD Bar */}
        <View style={[styles.bottomHudBar, isLandscape && styles.bottomHudBarLandscape]}>
          <View style={styles.statsPill}>
            <Badge label={`TAGS: ${tagsHit}`} variant="info" size="md" />
            <Badge
              label={`ACCURACY: ${
                shotsFired > 0 ? Math.round((tagsHit / shotsFired) * 100) : 100
              }%`}
              variant="purple"
              size="md"
            />
          </View>

          <View style={styles.triggerContainer}>
            <TouchableOpacity
              style={styles.triggerButton}
              activeOpacity={0.7}
              onPress={() => handleShootTarget(activeTarget)}
            >
              <View style={styles.triggerInner}>
                <Text style={styles.triggerIcon}>⚡</Text>
                <Text style={styles.triggerText}>FIRE TAG</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Pre-Match Countdown Overlay */}
      {countdown > 0 && (
        <View style={styles.countdownModal}>
          <Text style={styles.countdownSubtitle}>ARENA CALIBRATING</Text>
          <Text style={styles.countdownNumber}>{countdown}</Text>
          <Text style={styles.countdownHint}>ALIGN RETICLE AND TAG TARGETS</Text>
        </View>
      )}

      {/* In-Game Pause Modal */}
      <Modal visible={isPaused} transparent={true} animationType="fade">
        <View style={styles.pauseBackdrop}>
          <Card style={styles.pauseCard} highlighted={true}>
            <Text style={styles.pauseTitle}>MATCH PAUSED</Text>
            <Text style={styles.pauseSubtitle}>TACTICAL SUSPENSION</Text>

            <View style={styles.pauseStats}>
              <Text style={styles.pauseStatsText}>Current Score: {score}</Text>
              <Text style={styles.pauseStatsText}>Tags Registered: {tagsHit}</Text>
              <Text style={styles.pauseStatsText}>Time Remaining: {formatTimer(timeLeft)}</Text>
            </View>

            <Button
              title="RESUME MATCH"
              variant="primary"
              size="md"
              fullWidth={true}
              onPress={() => setIsPaused(false)}
              style={styles.pauseButton}
            />

            <Button
              title="TERMINATE MATCH"
              variant="danger"
              size="md"
              fullWidth={true}
              onPress={() => setShowEndConfirmation(true)}
              style={styles.pauseButton}
              accessibilityLabel="Terminate tournament match"
            />
          </Card>
        </View>
      </Modal>

      {/* Tournament End Confirmation Dialog Modal */}
      <Modal visible={showEndConfirmation} transparent={true} animationType="fade">
        <View style={styles.pauseBackdrop}>
          <Card style={styles.pauseCard} variant="danger" highlighted={true}>
            <Text style={styles.pauseTitle}>TERMINATE MATCH?</Text>
            <Text style={styles.pauseSubtitle}>CONFIRMATION REQUIRED</Text>

            <Text style={styles.confirmDescription}>
              Are you sure you want to end this tournament match early? All in-progress combat
              scores and telemetry will be finalized and archived to SQLite.
            </Text>

            <Button
              title="CONFIRM & TERMINATE"
              variant="danger"
              size="md"
              fullWidth={true}
              onPress={() => {
                setShowEndConfirmation(false);
                setIsPaused(false);
                handleEndGame();
              }}
              style={styles.pauseButton}
              accessibilityLabel="Confirm early match termination"
            />

            <Button
              title="RESUME COMBAT"
              variant="outline"
              size="md"
              fullWidth={true}
              onPress={() => setShowEndConfirmation(false)}
              accessibilityLabel="Cancel termination and resume match"
            />
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  viewportLayer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  cameraView: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  simulatorBackground: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#070B14',
  },
  touchCatcher: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  gridOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.25,
  },
  gridLineHorizontal: {
    position: 'absolute',
    width: '100%',
    height: 1,
    backgroundColor: COLORS.primary,
  },
  gridLineVertical: {
    position: 'absolute',
    height: '100%',
    width: 1,
    backgroundColor: COLORS.primary,
  },
  cameraFeedBadge: {
    position: 'absolute',
    top: 56,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(10, 14, 23, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  dotActive: {
    backgroundColor: '#10B981', // Glowing Green Optical Sensor
  },
  dotSimulator: {
    backgroundColor: COLORS.primary, // Laser Cyan
  },
  cameraFeedText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.8,
  },
  reticleAnchor: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetEntity: {
    position: 'absolute',
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetCore: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  targetStandard: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(6, 182, 212, 0.25)',
  },
  targetBonus: {
    borderColor: COLORS.accent,
    backgroundColor: 'rgba(245, 158, 11, 0.35)',
  },
  targetIcon: {
    fontSize: 22,
  },
  targetScoreBadge: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: -2,
  },
  feedbackContainer: {
    position: 'absolute',
    top: '30%',
    alignSelf: 'center',
  },
  feedbackText: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.9)',
    textShadowRadius: 6,
  },
  feedbackTag: {
    color: COLORS.primaryLight,
  },
  feedbackMiss: {
    color: COLORS.danger,
  },
  hudOverlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'space-between',
    padding: 16,
  },
  hudOverlayLandscape: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  topHudBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(10, 14, 23, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(51, 65, 85, 0.6)',
  },
  hudLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1,
  },
  scoreHud: {
    minWidth: 70,
  },
  scoreValue: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  timerHud: {
    alignItems: 'center',
  },
  timerValue: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: 2,
  },
  timerUrgent: {
    color: COLORS.danger,
  },
  topActions: {
    flexDirection: 'row',
    gap: 6,
  },
  headerButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  bottomHudBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomHudBarLandscape: {
    paddingBottom: 4,
  },
  statsPill: {
    flexDirection: 'row',
    gap: 8,
  },
  triggerContainer: {
    alignItems: 'flex-end',
  },
  triggerButton: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(6, 182, 212, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 6,
  },
  triggerInner: {
    alignItems: 'center',
  },
  triggerIcon: {
    fontSize: 26,
  },
  triggerText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 0.8,
  },
  countdownModal: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(10, 14, 23, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownSubtitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 3,
    marginBottom: 16,
  },
  countdownNumber: {
    fontSize: 96,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: 4,
  },
  countdownHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
    letterSpacing: 1.5,
    marginTop: 20,
  },
  pauseBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  pauseCard: {
    width: '100%',
    maxWidth: 360,
    padding: 24,
    alignItems: 'center',
  },
  pauseTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: 2,
  },
  pauseSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 1.5,
    marginTop: 4,
    marginBottom: 16,
  },
  pauseStats: {
    width: '100%',
    backgroundColor: COLORS.surfaceHighlight,
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  pauseStatsText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginVertical: 2,
  },
  pauseButton: {
    marginBottom: 10,
  },
  confirmDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 20,
  },
});
