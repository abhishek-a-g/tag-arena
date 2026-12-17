import React from 'react';
import { StyleSheet, View, Text, type ViewStyle, type TextStyle } from 'react-native';
import { COLORS } from '../theme/colors';

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function Badge({
  label,
  variant = 'info',
  size = 'sm',
  style,
  textStyle,
}: BadgeProps): React.JSX.Element {
  return (
    <View style={[styles.badge, styles[variant], styles[size], style]}>
      <Text
        style={[
          styles.text,
          styles[`${variant}Text` as keyof typeof styles],
          styles[`${size}Text` as keyof typeof styles],
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sm: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  md: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  smText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  mdText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  text: {
    textTransform: 'uppercase',
  },
  // Variants
  info: {
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderColor: COLORS.primary,
  },
  infoText: {
    color: COLORS.primary,
  },
  success: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: COLORS.success,
  },
  successText: {
    color: COLORS.success,
  },
  warning: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderColor: COLORS.accent,
  },
  warningText: {
    color: COLORS.accent,
  },
  danger: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: COLORS.danger,
  },
  dangerText: {
    color: COLORS.danger,
  },
  purple: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderColor: COLORS.secondary,
  },
  purpleText: {
    color: '#C4B5FD',
  },
  neutral: {
    backgroundColor: COLORS.surfaceHighlight,
    borderColor: COLORS.border,
  },
  neutralText: {
    color: COLORS.textSecondary,
  },
});
