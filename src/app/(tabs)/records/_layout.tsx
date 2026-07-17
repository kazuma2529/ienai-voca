import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

export default function RecordsLayout() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background }, headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="completion" />
    </Stack>
  );
}
