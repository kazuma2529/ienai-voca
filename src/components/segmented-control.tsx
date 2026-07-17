import { Pressable, Text, View } from 'react-native';

import { colors, radii } from '@/theme/tokens';

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  accessibilityLabel,
}: {
  items: readonly { label: string; value: T; count?: number | undefined }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}) {
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: 'row',
        borderWidth: 1.5,
        borderColor: colors.primary,
        borderRadius: radii.control,
        overflow: 'hidden',
        minHeight: 48,
      }}
    >
      {items.map((item, index) => {
        const selected = item.value === value;
        return (
          <Pressable
            key={item.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(item.value)}
            style={{
              flex: 1,
              minHeight: 48,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? colors.primary : colors.surface,
              borderLeftWidth: index === 0 ? 0 : 1,
              borderLeftColor: colors.primary,
              paddingHorizontal: 6,
            }}
          >
            <Text
              numberOfLines={1}
              style={{ color: selected ? 'white' : colors.primaryDark, fontWeight: '700', fontSize: 16 }}
            >
              {item.label}{item.count === undefined ? '' : ` ${item.count}`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
