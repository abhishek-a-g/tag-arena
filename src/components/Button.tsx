import React, { type ReactNode } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  View,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { COLORS } from '../theme/colors';
import { feedback } from '../services/feedback/FeedbackService';

export type ButtonVariant =
  'primary' | 'secondary' | 'accent' | 'danger' | 'success' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  fullWidth = false,
  style,
  textStyle,
  accessibilityLabel,
}: ButtonProps): React.JSX.Element {
  const isInteractive = !disabled && !loading;

  const handlePress = (): void => {
    feedback.onButtonTap();
    onPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={!isInteractive}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !isInteractive }}
      style={[
        styles.base,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'outline' || variant === 'ghost' ? COLORS.primary : '#FFFFFF'}
        />
      ) : (
        <View style={styles.content}>
          {icon && <View style={styles.iconContainer}>{icon}</View>}
          <Text
            style={[
              styles.textBase,
              styles[`${variant}Text` as keyof typeof styles],
              styles[`${size}Text` as keyof typeof styles],
              disabled && styles.disabledText,
              textStyle,
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: 8,
  },
  // Sizes
  sm: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  md: {
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  lg: {
    paddingVertical: 18,
    paddingHorizontal: 28,
  },
  // Text sizes
  smText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  mdText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  lgText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  // Variants
  primary: {
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  primaryText: {
    color: '#041824',
  },
  secondary: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: '#A78BFA',
  },
  secondaryText: {
    color: '#FFFFFF',
  },
  accent: {
    backgroundColor: COLORS.accent,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  accentText: {
    color: '#1F1403',
  },
  danger: {
    backgroundColor: COLORS.danger,
    borderWidth: 1,
    borderColor: '#F87171',
  },
  dangerText: {
    color: '#FFFFFF',
  },
  success: {
    backgroundColor: COLORS.success,
    borderWidth: 1,
    borderColor: '#34D399',
  },
  successText: {
    color: '#022C22',
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  outlineText: {
    color: COLORS.primary,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ghostText: {
    color: COLORS.textSecondary,
  },
  // Disabled
  disabled: {
    backgroundColor: COLORS.surfaceHighlight,
    borderColor: COLORS.border,
    opacity: 0.6,
  },
  disabledText: {
    color: COLORS.textMuted,
  },
  textBase: {
    textTransform: 'uppercase',
  },
});
