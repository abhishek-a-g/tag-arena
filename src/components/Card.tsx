import React, { type ReactNode } from 'react';
import { StyleSheet, View, Text, type ViewStyle } from 'react-native';
import { COLORS } from '../theme/colors';

interface CardProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  highlighted?: boolean;
  variant?: 'default' | 'glow' | 'danger';
  style?: ViewStyle;
}

export function Card({
  children,
  title,
  subtitle,
  action,
  highlighted = false,
  variant = 'default',
  style,
}: CardProps): React.JSX.Element {
  return (
    <View
      style={[
        styles.card,
        highlighted && styles.highlighted,
        variant === 'glow' && styles.glow,
        variant === 'danger' && styles.dangerCard,
        style,
      ]}
    >
      {(title || action) && (
        <View style={styles.header}>
          <View style={styles.headerTextContainer}>
            {title && <Text style={styles.title}>{title}</Text>}
            {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          </View>
          {action && <View style={styles.actionContainer}>{action}</View>}
        </View>
      )}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginVertical: 6,
  },
  highlighted: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surfaceLight,
  },
  glow: {
    borderColor: COLORS.primaryLight,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  dangerCard: {
    borderColor: COLORS.danger,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(51, 65, 85, 0.4)',
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  actionContainer: {
    marginLeft: 8,
  },
  body: {
    width: '100%',
  },
});
