import React from 'react';
import { StyleSheet, View, Text, useWindowDimensions } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { COLORS } from '../theme/colors';
import type { HowToPlayScreenProps } from '../types/navigation';

export function HowToPlayScreen({ navigation }: HowToPlayScreenProps): React.JSX.Element {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const steps = [
    {
      step: '01',
      title: 'FORM A BLE TOURNAMENT',
      description:
        'Host an arena or join nearby players via offline Bluetooth Low Energy (BLE). No internet or cellular connection required.',
      icon: '📡',
      badge: 'LOBBY',
    },
    {
      step: '02',
      title: 'AIM REAR OPTICAL SENSOR',
      description:
        'Hold your phone in portrait or landscape. The rear camera acts as your laser viewfinder, scanning physical opponents.',
      icon: '📷',
      badge: 'VISION',
    },
    {
      step: '03',
      title: 'LOCK-ON & FIRE VIRTUAL TAG',
      description:
        'Center the virtual HUD reticle on an opponent or simulated target. Hit "FIRE TAG" to transmit laser pulses and register tags.',
      icon: '⚡',
      badge: 'COMBAT',
    },
    {
      step: '04',
      title: 'DOMINATE THE LEADERBOARD',
      description:
        'Rack up scores, bonus tags, and high accuracy streaks before the match timer expires. Results sync to local SQLite archives.',
      icon: '🏆',
      badge: 'VICTORY',
    },
  ];

  return (
    <ScreenContainer
      title="FIELD MANUAL"
      subtitle="TACTICAL OPERATIONS BRIEFING"
      onBack={() => navigation.navigate('Home')}
      scrollable={true}
    >
      <View style={[styles.layout, isLandscape && styles.layoutLandscape]}>
        {/* Left Side: Steps */}
        <View style={[styles.stepsColumn, isLandscape && styles.stepsColumnLandscape]}>
          <Text style={styles.sectionHeader}>TACTICAL PROTOCOL</Text>

          {steps.map(item => (
            <Card key={item.step} style={styles.stepCard} highlighted={item.step === '01'}>
              <View style={styles.stepRow}>
                <View style={styles.stepNumberContainer}>
                  <Text style={styles.stepNumber}>{item.step}</Text>
                  <Text style={styles.stepIcon}>{item.icon}</Text>
                </View>

                <View style={styles.stepContent}>
                  <View style={styles.stepHeaderRow}>
                    <Text style={styles.stepTitle}>{item.title}</Text>
                    <Badge label={item.badge} variant="info" size="sm" />
                  </View>
                  <Text style={styles.stepDescription}>{item.description}</Text>
                </View>
              </View>
            </Card>
          ))}
        </View>

        {/* Right Side: Pro Tips & Navigation */}
        <View style={[styles.tipsColumn, isLandscape && styles.tipsColumnLandscape]}>
          <Card title="TACTICAL TIPS & RULES" style={styles.tipsCard} highlighted={true}>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>›</Text>
              <Text style={styles.tipText}>
                Maintain line-of-sight within 10-15 meters for optimal BLE transmission.
              </Text>
            </View>

            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>›</Text>
              <Text style={styles.tipText}>
                Bonus targets flash golden and award +250 points compared to standard +100 tags.
              </Text>
            </View>

            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>›</Text>
              <Text style={styles.tipText}>
                Enable haptics in Settings to feel tactile lock-on confirmation through device
                vibrations.
              </Text>
            </View>

            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>›</Text>
              <Text style={styles.tipText}>
                Landscape mode provides wider peripheral vision and dual-thumb tactical controls.
              </Text>
            </View>
          </Card>

          <View style={styles.actions}>
            <Button
              title="ENTER MULTIPLAYER LOBBY"
              variant="primary"
              size="lg"
              fullWidth={true}
              onPress={() => navigation.navigate('BluetoothLobby', { mode: 'host' })}
              style={styles.actionButton}
              accessibilityLabel="Enter Bluetooth multiplayer lobby"
            />

            <Button
              title="RETURN TO HOME"
              variant="outline"
              size="md"
              fullWidth={true}
              onPress={() => navigation.navigate('Home')}
              accessibilityLabel="Return to main home screen"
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
  stepsColumn: {
    marginBottom: 16,
  },
  stepsColumnLandscape: {
    flex: 1.2,
    marginBottom: 0,
  },
  tipsColumn: {
    flex: 1,
  },
  tipsColumnLandscape: {
    flex: 1,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textMuted,
    letterSpacing: 1.5,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  stepCard: {
    padding: 14,
    marginVertical: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepNumberContainer: {
    alignItems: 'center',
    marginRight: 14,
    minWidth: 38,
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.primary,
    letterSpacing: 1,
  },
  stepIcon: {
    fontSize: 22,
    marginTop: 6,
  },
  stepContent: {
    flex: 1,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 0.8,
    flex: 1,
    paddingRight: 8,
  },
  stepDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  tipsCard: {
    padding: 16,
    marginBottom: 16,
  },
  tipItem: {
    flexDirection: 'row',
    marginVertical: 6,
    paddingRight: 8,
  },
  tipBullet: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.primary,
    marginRight: 8,
    lineHeight: 18,
  },
  tipText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    flex: 1,
  },
  actions: {
    marginTop: 4,
  },
  actionButton: {
    marginBottom: 10,
  },
});
