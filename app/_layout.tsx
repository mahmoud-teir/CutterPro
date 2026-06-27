/**
 * Root Layout — CutterPro App
 * Loads fonts, configures navigation theme, and manages splash screen.
 */
import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
} from '@expo-google-fonts/jetbrains-mono';
import 'react-native-reanimated';

import { Colors } from '../src/constants/theme';
import { initDatabase } from '../src/services/database';

import { Platform } from 'react-native';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  initialRouteName: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
  });

  const [skiaLoaded, setSkiaLoaded] = useState(Platform.OS !== 'web');

  useEffect(() => {
    if (fontError) throw fontError;
  }, [fontError]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      // Prevent Emscripten from incorrectly detecting Node.js environment.
      // We only remove `process.versions` (which Emscripten checks) instead of
      // destroying the entire `process` object, because Expo's LogBox needs
      // `process.env` to work properly.
      if (typeof process !== 'undefined' && process.versions) {
        try {
          delete (process as any).versions;
        } catch (e) {}
      }

      // We inject CanvasKit globally via script tag in +html.tsx to bypass Emscripten/Metro polyfill conflicts!
      // Here we just wait for it to become available on the global object.
      console.log('[CutterPro] Waiting for global CanvasKit...');
      const checkInterval = setInterval(() => {
        if (typeof (globalThis as any).CanvasKit !== 'undefined') {
          console.log('[CutterPro] global CanvasKit is ready!');
          clearInterval(checkInterval);
          setSkiaLoaded(true);
        }
      }, 100);

      // Timeout fallback after 10 seconds just in case
      setTimeout(() => {
        if (typeof (globalThis as any).CanvasKit === 'undefined') {
          console.error('[CutterPro] Timed out waiting for CanvasKit script to load.');
          setSkiaLoaded(true); // Don't block app forever
        }
      }, 10000);
    }
  }, []);

  useEffect(() => {
    if (fontsLoaded && skiaLoaded) {
      SplashScreen.hideAsync();
      // Initialize SQLite database
      initDatabase().catch(console.warn);
    }
  }, [fontsLoaded, skiaLoaded]);

  if (!fontsLoaded || !skiaLoaded) {
    return null;
  }

  // Custom navigation theme matching our design system
  const navTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          primary: Colors.dark.primary,
          background: Colors.dark.background,
          card: Colors.dark.surface,
          text: Colors.dark.text,
          border: Colors.dark.border,
          notification: Colors.dark.danger,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          primary: Colors.light.primary,
          background: Colors.light.background,
          card: Colors.light.surface,
          text: Colors.light.text,
          border: Colors.light.border,
          notification: Colors.light.danger,
        },
      };

  return (
    <ThemeProvider value={navTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="connect"
          options={{
            title: 'Connect Plotter',
            presentation: 'modal',
            headerStyle: { backgroundColor: isDark ? Colors.dark.surface : Colors.light.surface },
            headerTintColor: isDark ? Colors.dark.text : Colors.light.text,
          }}
        />
        <Stack.Screen
          name="cut-preview"
          options={{
            title: 'Cut Preview',
            presentation: 'modal',
            headerStyle: { backgroundColor: isDark ? Colors.dark.surface : Colors.light.surface },
            headerTintColor: isDark ? Colors.dark.text : Colors.light.text,
          }}
        />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}
