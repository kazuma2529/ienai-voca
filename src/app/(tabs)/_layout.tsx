import { Icon, Label, NativeTabs } from 'expo-router/unstable-native-tabs';

import { colors } from '@/theme/tokens';

export default function TabLayout() {
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      blurEffect="none"
      disableTransparentOnScrollEdge
      iconColor={{ default: colors.tabInactive, selected: colors.primary }}
      labelStyle={{ default: { color: colors.tabInactive }, selected: { color: colors.primary } }}
      shadowColor={colors.border}
      tintColor={colors.primary}>
      <NativeTabs.Trigger name="learn">
        <Icon sf="book.fill" />
        <Label>学ぶ</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="review">
        <Icon sf="arrow.clockwise" />
        <Label>復習</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="records">
        <Icon sf="chart.bar.fill" />
        <Label>記録</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
