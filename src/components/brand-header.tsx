import { Pressable, Text, View } from 'react-native';

import { SymbolIcon } from '@/components/symbol-icon';
import { colors } from '@/theme/tokens';

export function BrandHeader({ onSearch }: { onSearch: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 }}>
        <SymbolIcon name="book.closed.fill" color={colors.primary} size={43} weight="bold" />
        <View style={{ gap: 2, flexShrink: 1 }}>
          <Text selectable style={{ color: colors.primary, fontSize: 28, lineHeight: 34, fontWeight: '800' }}>
            ことば帳
          </Text>
          <Text selectable style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>
            言えそうで言えない英単語
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="ジャンルを検索"
        onPress={onSearch}
        hitSlop={8}
        style={({ pressed }) => ({
          width: 50,
          height: 50,
          borderRadius: 25,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? '#DCEEFF' : colors.primarySoft,
        })}
      >
        <SymbolIcon name="magnifyingglass" color={colors.primaryDark} size={26} weight="semibold" />
      </Pressable>
    </View>
  );
}
