import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { SymbolIcon } from '@/components/symbol-icon';
import type { GenreSummary } from '@/domain/types';
import { cardShadow, colors, radii } from '@/theme/tokens';

export function GenreCard({
  genre,
  onPress,
  selectable = false,
  selected = false,
}: {
  genre: GenreSummary;
  onPress: () => void;
  selectable?: boolean;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={selectable ? 'checkbox' : 'button'}
      accessibilityState={selectable ? { checked: selected } : undefined}
      accessibilityLabel={`${genre.nameJa}。${genre.descriptionJa}${genre.completed ? '。達成済み' : ''}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: selectable ? 92 : 150,
        borderRadius: radii.card,
        borderCurve: 'continuous',
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: pressed ? '#F0F8FF' : colors.surface,
        boxShadow: cardShadow,
        padding: selectable ? 12 : 14,
        gap: selectable ? 8 : 10,
      })}
    >
      <View style={{ flexDirection: selectable ? 'row' : 'column', alignItems: selectable ? 'center' : 'flex-start', gap: selectable ? 8 : 10, flex: 1 }}>
        {genre.imageUri ? (
          <Image
            source={{ uri: genre.imageUri }}
            contentFit="contain"
            style={{ width: selectable ? 56 : 68, height: selectable ? 56 : 68, borderRadius: 14 }}
          />
        ) : (
          <View
            style={{
              width: selectable ? 56 : 68,
              height: selectable ? 56 : 68,
              borderRadius: 14,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: selectable ? 34 : 40 }}>{genre.imageEmoji ?? '📘'}</Text>
          </View>
        )}
        <View style={{ flex: 1, gap: 4 }}>
          <Text numberOfLines={2} style={{ color: colors.text, fontWeight: '800', fontSize: selectable ? 16 : 18, lineHeight: selectable ? 21 : 24 }}>
            {genre.nameJa}
          </Text>
          {!selectable && (
            <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>{genre.descriptionJa}</Text>
          )}
        </View>
        {selectable ? (
          <SymbolIcon
            name={selected ? 'checkmark.circle.fill' : 'circle'}
            color={selected ? colors.primary : '#CBD5E1'}
            size={28}
          />
        ) : (
          <SymbolIcon name={genre.completed ? 'checkmark.circle.fill' : 'chevron.right'} color={colors.primary} size={22} />
        )}
      </View>
    </Pressable>
  );
}
