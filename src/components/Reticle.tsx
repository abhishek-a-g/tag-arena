import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../theme/colors';

interface ReticleProps {
  size?: number;
  locked?: boolean;
}

export function Reticle({ size = 180, locked = false }: ReticleProps): React.JSX.Element {
  const half = size / 2;
  const color = locked ? COLORS.danger : COLORS.primary;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
        },
      ]}
      pointerEvents="none"
    >
      {/* Outer Ring */}
      <View
        style={[
          styles.outerRing,
          {
            width: size,
            height: size,
            borderRadius: half,
            borderColor: color,
          },
          locked && styles.lockedRing,
        ]}
      />

      {/* Inner Ring */}
      <View
        style={[
          styles.innerRing,
          {
            width: size * 0.5,
            height: size * 0.5,
            borderRadius: (size * 0.5) / 2,
            borderColor: color,
          },
        ]}
      />

      {/* Crosshairs */}
      <View style={[styles.crosshairVerticalTop, { backgroundColor: color, height: size * 0.2 }]} />
      <View
        style={[styles.crosshairVerticalBottom, { backgroundColor: color, height: size * 0.2 }]}
      />
      <View
        style={[styles.crosshairHorizontalLeft, { backgroundColor: color, width: size * 0.2 }]}
      />
      <View
        style={[styles.crosshairHorizontalRight, { backgroundColor: color, width: size * 0.2 }]}
      />

      {/* Center Dot */}
      <View
        style={[
          styles.centerDot,
          {
            backgroundColor: color,
          },
        ]}
      />

      {/* Corner Brackets */}
      <View style={[styles.cornerTopLeft, { borderColor: color }]} />
      <View style={[styles.cornerTopRight, { borderColor: color }]} />
      <View style={[styles.cornerBottomLeft, { borderColor: color }]} />
      <View style={[styles.cornerBottomRight, { borderColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  outerRing: {
    position: 'absolute',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    opacity: 0.85,
  },
  lockedRing: {
    borderStyle: 'solid',
    borderWidth: 2.5,
    shadowColor: COLORS.danger,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  innerRing: {
    position: 'absolute',
    borderWidth: 1,
    opacity: 0.6,
  },
  crosshairVerticalTop: {
    position: 'absolute',
    top: 4,
    width: 2,
  },
  crosshairVerticalBottom: {
    position: 'absolute',
    bottom: 4,
    width: 2,
  },
  crosshairHorizontalLeft: {
    position: 'absolute',
    left: 4,
    height: 2,
  },
  crosshairHorizontalRight: {
    position: 'absolute',
    right: 4,
    height: 2,
  },
  centerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  cornerTopLeft: {
    position: 'absolute',
    top: -8,
    left: -8,
    width: 14,
    height: 14,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cornerTopRight: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 14,
    height: 14,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cornerBottomLeft: {
    position: 'absolute',
    bottom: -8,
    left: -8,
    width: 14,
    height: 14,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cornerBottomRight: {
    position: 'absolute',
    bottom: -8,
    right: -8,
    width: 14,
    height: 14,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
});
