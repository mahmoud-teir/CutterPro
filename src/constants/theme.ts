/**
 * CutterPro Design System
 * Premium dark-mode-first design tokens for a commercial vinyl cutter app.
 */

export const Colors = {
  dark: {
    // Backgrounds
    background: '#0A0E17',
    surface: '#121828',
    surfaceElevated: '#1A2235',
    surfaceHighlight: '#1E2840',

    // Borders
    border: '#2A3448',
    borderLight: '#1F2937',
    borderFocus: '#3B82F6',

    // Primary — Blue
    primary: '#3B82F6',
    primaryLight: '#60A5FA',
    primaryDark: '#2563EB',
    primaryMuted: 'rgba(59, 130, 246, 0.15)',

    // Accent — Purple
    accent: '#8B5CF6',
    accentLight: '#A78BFA',
    accentMuted: 'rgba(139, 92, 246, 0.15)',

    // Semantic
    success: '#10B981',
    successMuted: 'rgba(16, 185, 129, 0.15)',
    warning: '#F59E0B',
    warningMuted: 'rgba(245, 158, 11, 0.15)',
    danger: '#EF4444',
    dangerMuted: 'rgba(239, 68, 68, 0.15)',
    info: '#06B6D4',
    infoMuted: 'rgba(6, 182, 212, 0.15)',

    // Text
    text: '#F1F5F9',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    textInverse: '#0A0E17',

    // Canvas specific
    canvasBackground: '#0D1117',
    canvasGrid: 'rgba(59, 130, 246, 0.12)',
    canvasGridMajor: 'rgba(59, 130, 246, 0.25)',
    canvasSelection: '#3B82F6',
    canvasSelectionFill: 'rgba(59, 130, 246, 0.1)',
    canvasCutPath: '#10B981',
    canvasMovePath: '#64748B',

    // Gradients (start, end)
    gradientPrimary: ['#3B82F6', '#8B5CF6'] as [string, string],
    gradientAccent: ['#8B5CF6', '#EC4899'] as [string, string],
    gradientSurface: ['#121828', '#1A2235'] as [string, string],
    gradientSuccess: ['#10B981', '#06B6D4'] as [string, string],
  },
  light: {
    background: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceElevated: '#F1F5F9',
    surfaceHighlight: '#E2E8F0',

    border: '#E2E8F0',
    borderLight: '#F1F5F9',
    borderFocus: '#3B82F6',

    primary: '#2563EB',
    primaryLight: '#3B82F6',
    primaryDark: '#1D4ED8',
    primaryMuted: 'rgba(37, 99, 235, 0.08)',

    accent: '#7C3AED',
    accentLight: '#8B5CF6',
    accentMuted: 'rgba(124, 58, 237, 0.08)',

    success: '#059669',
    successMuted: 'rgba(5, 150, 105, 0.08)',
    warning: '#D97706',
    warningMuted: 'rgba(217, 119, 6, 0.08)',
    danger: '#DC2626',
    dangerMuted: 'rgba(220, 38, 38, 0.08)',
    info: '#0891B2',
    infoMuted: 'rgba(8, 145, 178, 0.08)',

    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#94A3B8',
    textInverse: '#F1F5F9',

    canvasBackground: '#FFFFFF',
    canvasGrid: 'rgba(37, 99, 235, 0.15)',
    canvasGridMajor: 'rgba(37, 99, 235, 0.30)',
    canvasSelection: '#2563EB',
    canvasSelectionFill: 'rgba(37, 99, 235, 0.08)',
    canvasCutPath: '#059669',
    canvasMovePath: '#94A3B8',

    gradientPrimary: ['#2563EB', '#7C3AED'] as [string, string],
    gradientAccent: ['#7C3AED', '#DB2777'] as [string, string],
    gradientSurface: ['#FFFFFF', '#F1F5F9'] as [string, string],
    gradientSuccess: ['#059669', '#0891B2'] as [string, string],
  },
} as const;

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
  '7xl': 80,
} as const;

export const BorderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  full: 9999,
} as const;

export const Typography = {
  // Font Families
  fonts: {
    heading: 'Inter_700Bold',
    headingSemibold: 'Inter_600SemiBold',
    body: 'Inter_400Regular',
    bodyMedium: 'Inter_500Medium',
    bodySemibold: 'Inter_600SemiBold',
    mono: 'JetBrainsMono_400Regular',
    monoMedium: 'JetBrainsMono_500Medium',
  },
  // Font Sizes
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 48,
  },
  // Line Heights
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.7,
  },
  // Letter Spacing
  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 0.5,
    wider: 1,
  },
} as const;

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 12,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  }),
} as const;

export const Animation = {
  fast: 150,
  normal: 250,
  slow: 400,
  spring: {
    damping: 15,
    stiffness: 150,
    mass: 1,
  },
  springBouncy: {
    damping: 10,
    stiffness: 200,
    mass: 0.8,
  },
} as const;

export type ThemeMode = 'dark' | 'light';
export type ThemeColors = typeof Colors.dark;
