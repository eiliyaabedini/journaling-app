import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { useFonts } from '../hooks/useFonts';
import { initDatabase } from '../lib/database';

export default function RootLayout() {
  const fontsLoaded = useFonts();

  useEffect(() => {
    // Initialize database on app start
    initDatabase().catch(console.error);
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="create" />
      <Stack.Screen name="story/[id]" />
    </Stack>
  );
}
