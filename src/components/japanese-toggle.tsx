import { Switch, Text, View } from 'react-native';

import { SymbolIcon } from '@/components/symbol-icon';
import { cardShadow, colors, radii } from '@/theme/tokens';

export function JapaneseToggle({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View
      style={{
        minHeight: 64,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.control,
        boxShadow: cardShadow,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <SymbolIcon name="eye.fill" color={colors.primary} size={24} />
        <Text style={{ color: colors.muted, fontSize: 17, fontWeight: '600' }}>日本語を表示</Text>
      </View>
      <Switch
        accessibilityLabel="日本語を表示"
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#CBD5E1', true: colors.primary }}
      />
    </View>
  );
}
