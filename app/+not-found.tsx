/**
 * Not Found Screen
 */
import { Link, Stack } from 'expo-router';
import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { Colors, Typography, BorderRadius } from '../src/constants/theme';

export default function NotFoundScreen() {
  const isDark = useColorScheme() === 'dark';
  const c = isDark ? Colors.dark : Colors.light;

  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={[s.root, { backgroundColor: c.background }]}>
        <AlertCircle size={48} color={c.danger} />
        <Text style={[s.title, { color: c.text, fontFamily: Typography.fonts.heading }]}>Page Not Found</Text>
        <Link href="/" style={[s.link, { color: c.primary, fontFamily: Typography.fonts.bodySemibold }]}>Go to Home</Link>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  title: { fontSize: 20 },
  link: { fontSize: 16, marginTop: 8 },
});
