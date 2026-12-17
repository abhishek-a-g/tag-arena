import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Button } from './Button';
import { Card } from './Card';
import { Badge } from './Badge';
import { COLORS } from '../theme/colors';
import type { CameraPermissionState } from '../services/camera/types';

interface CameraFallbackViewProps {
  permissionState: CameraPermissionState;
  hasError: boolean;
  errorMessage: string | null;
  onRequestPermission: () => void;
  onOpenSettings: () => void;
  onEnableSimulator: () => void;
  onBack: () => void;
}

export function CameraFallbackView({
  permissionState,
  hasError,
  errorMessage,
  onRequestPermission,
  onOpenSettings,
  onEnableSimulator,
  onBack,
}: CameraFallbackViewProps): React.JSX.Element {
  const isPermanentlyDenied = permissionState === 'permanently_denied';
  const isDenied = permissionState === 'denied';

  return (
    <View style={styles.container}>
      <Card style={styles.card} variant="danger" highlighted={true}>
        <View style={styles.header}>
          <Text style={styles.icon}>📷</Text>
          <Text style={styles.title}>OPTICAL VIEWFINDER STATUS</Text>
          <Badge
            label={
              isPermanentlyDenied
                ? 'ACCESS BLOCKED'
                : isDenied
                  ? 'PERMISSION DENIED'
                  : 'UNAVAILABLE'
            }
            variant="danger"
            size="sm"
            style={styles.badge}
          />
        </View>

        <Text style={styles.description}>
          {isPermanentlyDenied
            ? 'Camera permission has been permanently denied on this device. Tag Arena requires rear optical sensor access to render the physical targeting arena.'
            : isDenied
              ? 'Camera permission was not granted. Tag Arena requires rear camera access to display the live arena environment in real time.'
              : hasError
                ? `Optical sensor failed to initialize: ${errorMessage || 'Device camera error'}.`
                : 'Optical sensor access is required to render the live targeting arena.'}
        </Text>

        <View style={styles.privacyNotice}>
          <Text style={styles.privacyTitle}>PRIVACY & SENSOR ASSURANCE</Text>
          <Text style={styles.privacyText}>
            The camera is used strictly as a live, real-time optical viewfinder. Tag Arena does not
            photograph, record, upload, or persist any video or visual data.
          </Text>
        </View>

        <View style={styles.actions}>
          {isPermanentlyDenied ? (
            <Button
              title="OPEN DEVICE SETTINGS"
              variant="primary"
              size="md"
              fullWidth={true}
              onPress={onOpenSettings}
              style={styles.actionButton}
            />
          ) : (
            <Button
              title="GRANT CAMERA PERMISSION"
              variant="primary"
              size="md"
              fullWidth={true}
              onPress={onRequestPermission}
              style={styles.actionButton}
            />
          )}

          <Button
            title="CONTINUE IN SIMULATOR MODE"
            variant="secondary"
            size="md"
            fullWidth={true}
            onPress={onEnableSimulator}
            style={styles.actionButton}
          />

          <Button
            title="RETURN TO ARENA LOBBY"
            variant="ghost"
            size="sm"
            fullWidth={true}
            onPress={onBack}
          />
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 16,
  },
  icon: {
    fontSize: 42,
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  badge: {
    marginTop: 8,
  },
  description: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 16,
  },
  privacyNotice: {
    backgroundColor: COLORS.surfaceHighlight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  privacyTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primaryLight,
    letterSpacing: 1,
    marginBottom: 4,
  },
  privacyText: {
    fontSize: 11,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
  actions: {
    width: '100%',
  },
  actionButton: {
    marginBottom: 10,
  },
});
