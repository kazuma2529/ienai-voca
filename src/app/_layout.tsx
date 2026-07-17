import 'react-native-reanimated';

import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppServicesProvider } from '@/app-services';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppServicesProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </AppServicesProvider>
    </GestureHandlerRootView>
  );
}
