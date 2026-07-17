import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export default function LearnLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerBackButtonDisplayMode: 'minimal',
        headerTintColor: colors.primary,
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="search" options={{ title: 'ジャンルを検索' }} />
      <Stack.Screen name="genre/[genreId]" options={{ headerShown: false }} />
    </Stack>
  );
}
