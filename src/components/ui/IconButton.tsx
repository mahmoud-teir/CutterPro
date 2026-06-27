/**
 * IconButton — Circular icon button component.
 */
import React from 'react';
import {
  TouchableOpacity,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { BorderRadius, Spacing } from '../../constants/theme';

type IconButtonSize = 'sm' | 'md' | 'lg';
type IconButtonVariant = 'default' | 'primary' | 'ghost' | 'danger';

interface IconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  size?: IconButtonSize;
  variant?: IconButtonVariant;
  active?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function IconButton({
  icon,
  onPress,
  size = 'md',
  variant = 'default',
  active = false,
  disabled = false,
  style,
}: IconButtonProps) {
  const { colors } = useTheme();

  const sizeValue = SIZE_MAP[size];

  const getVariantStyle = (): ViewStyle => {
    if (active) {
      return {
        backgroundColor: colors.primaryMuted,
        borderWidth: 1.5,
        borderColor: colors.primary,
      };
    }

    switch (variant) {
      case 'primary':
        return {
          backgroundColor: colors.primary,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
        };
      case 'danger':
        return {
          backgroundColor: colors.dangerMuted,
        };
      default:
        return {
          backgroundColor: colors.surfaceElevated,
          borderWidth: 1,
          borderColor: colors.border,
        };
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={[
        styles.base,
        {
          width: sizeValue,
          height: sizeValue,
          borderRadius: sizeValue / 2,
        },
        getVariantStyle(),
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon}
    </TouchableOpacity>
  );
}

const SIZE_MAP: Record<IconButtonSize, number> = {
  sm: 36,
  md: 44,
  lg: 52,
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.4,
  },
});
