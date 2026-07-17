import type { ReactElement } from 'react';
import { FlatList, View } from 'react-native';

import { GenreCard } from '@/components/genre-card';
import type { GenreSummary } from '@/domain/types';

type GenreRow = [GenreSummary, GenreSummary?];

function rowsOf(genres: GenreSummary[]): GenreRow[] {
  const rows: GenreRow[] = [];
  for (let index = 0; index < genres.length; index += 2) {
    const first = genres[index];
    const second = genres[index + 1];
    if (first) rows.push(second ? [first, second] : [first]);
  }
  return rows;
}

export function GenreGrid({
  genres,
  onPress,
  selectable = false,
  selectedIds = new Set<string>(),
  header,
  footer,
  onInteraction,
}: {
  genres: GenreSummary[];
  onPress: (genre: GenreSummary) => void;
  selectable?: boolean;
  selectedIds?: ReadonlySet<string>;
  header?: ReactElement | undefined;
  footer?: ReactElement | undefined;
  onInteraction?: (() => void) | undefined;
}) {
  return (
    <FlatList
      data={rowsOf(genres)}
      keyExtractor={(row) => row.filter((genre) => genre !== undefined).map((genre) => genre.id).join(':')}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32, gap: 14 }}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      onScrollBeginDrag={onInteraction}
      keyboardDismissMode="on-drag"
      renderItem={({ item }) => (
        <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 14 }}>
          {item.map((genre) =>
            genre ? (
              <GenreCard
                key={genre.id}
                genre={genre}
                selectable={selectable}
                selected={selectedIds.has(genre.id)}
                onPress={() => onPress(genre)}
              />
            ) : null,
          )}
          {item.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      )}
    />
  );
}
