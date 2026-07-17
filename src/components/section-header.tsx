import { Text, View } from 'react-native';

import { SymbolIcon } from '@/components/symbol-icon';
import { colors } from '@/theme/tokens';

export function SectionHeader({
  icon,
  title,
  subtitle,
}: {
  icon: Parameters<typeof SymbolIcon>[0]['name'];
  title: string;
  subtitle: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <SymbolIcon name={icon} color={colors.primary} size={44} weight="bold" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text selectable style={{ color: colors.primaryDark, fontSize: 28, lineHeight: 34, fontWeight: '800' }}>
          {title}
        </Text>
        <Text selectable style={{ color: colors.muted, fontSize: 14, lineHeight: 20 }}>
          {subtitle}
        </Text>
      </View>
    </View>
  );
}
