import { Pressable, Text, View } from 'react-native';

import { SymbolIcon } from '@/components/symbol-icon';
import { colors } from '@/theme/tokens';

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
}) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 }}>
      <SymbolIcon name="checkmark.circle.fill" color={colors.primary} size={48} />
      <Text selectable style={{ color: colors.text, fontSize: 20, fontWeight: '800', textAlign: 'center' }}>
        {title}
      </Text>
      <Text selectable style={{ color: colors.muted, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>
        {message}
      </Text>
      {actionLabel && onAction && (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={{ backgroundColor: colors.primary, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 22 }}
        >
          <Text style={{ color: 'white', fontWeight: '700' }}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}
