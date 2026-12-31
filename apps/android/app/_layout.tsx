import { Stack } from 'expo-router';
import { MobileProvider } from '@/context/MobileContext';

export default function RootLayout() {
  return (
    <MobileProvider>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="place/[placeId]"
          options={{ title: 'Place Details', headerBackTitle: 'Back' }}
        />
      </Stack>
    </MobileProvider>
  );
}
