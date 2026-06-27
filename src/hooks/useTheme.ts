/**
 * Theme hook — provides current color scheme and theme tokens.
 */
import { useColorScheme } from 'react-native';
import { Colors, type ThemeColors } from '../constants/theme';

export function useTheme() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors: ThemeColors = isDark ? Colors.dark : Colors.light;

  return {
    colors,
    isDark,
    colorScheme: colorScheme ?? 'dark',
  };
}
