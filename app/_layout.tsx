import { Stack } from 'expo-router';
import { useFonts } from '../hooks/useFonts';
import { AuthProvider } from '../contexts/AuthProvider';

export default function RootLayout() {
  const fontsLoaded = useFonts();

  if (!fontsLoaded) {
    return null;
  }

  return (
    <AuthProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="create" />
        <Stack.Screen name="story/[id]" />
      </Stack>
    </AuthProvider>
  );
}
