import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActionSheetIOS, Pressable, Text, View } from 'react-native';

import { useAppServices, queryKeys } from '@/app-services';
import { BrandHeader } from '@/components/brand-header';
import { EmptyState } from '@/components/empty-state';
import { GenreGrid } from '@/components/genre-grid';
import { ScreenBackground } from '@/components/screen-background';
import { SymbolIcon } from '@/components/symbol-icon';
import type { GenreSortMode } from '@/domain/types';
import { colors } from '@/theme/tokens';

export function GenreListScreen({ query = '', searchMode = false }: { query?: string; searchMode?: boolean }) {
  const { catalog, preferences } = useAppServices();
  const [sortMode, setSortMode] = useState<GenreSortMode>('recommended');

  useEffect(() => {
    preferences.get<GenreSortMode>('genre_sort_mode', 'recommended').then(setSortMode).catch(() => undefined);
  }, [preferences]);

  const genres = useQuery({
    queryKey: [...queryKeys.genres, query.trim(), sortMode],
    queryFn: () => catalog.listGenres(query, sortMode),
  });

  const chooseSort = () => {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: 'ジャンルの並び順',
        options: ['キャンセル', 'おすすめ順', '未達成優先'],
        cancelButtonIndex: 0,
      },
      (index) => {
        const next = index === 2 ? 'incomplete-first' : index === 1 ? 'recommended' : null;
        if (!next) return;
        setSortMode(next);
        void preferences.set('genre_sort_mode', next);
      },
    );
  };

  const header = searchMode ? undefined : (
    <View style={{ gap: 26, paddingBottom: 8 }}>
      <BrandHeader onSearch={() => router.push('/learn/search')} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Text selectable style={{ color: colors.text, fontSize: 25, lineHeight: 32, fontWeight: '800', flex: 1 }}>
          ジャンルを選んで学ぶ
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="ジャンルの並び順を変更"
          onPress={chooseSort}
          style={{
            minHeight: 44,
            borderWidth: 1.5,
            borderColor: colors.primary,
            borderRadius: 23,
            paddingHorizontal: 16,
            flexDirection: 'row',
            gap: 7,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>
            {sortMode === 'recommended' ? 'おすすめ順' : '未達成優先'}
          </Text>
          <SymbolIcon name="chevron.down" color={colors.primary} size={15} weight="bold" />
        </Pressable>
      </View>
    </View>
  );

  return (
    <ScreenBackground>
      <GenreGrid
        genres={genres.data ?? []}
        header={header}
        onPress={(genre) => {
          router.push({ pathname: '/learn/genre/[genreId]', params: { genreId: genre.id } });
        }}
        footer={
          !genres.isLoading && (genres.data?.length ?? 0) === 0 ? (
            <EmptyState
              title="ジャンルが見つかりません"
              message="検索語を短くするか、検索を解除してください。"
              actionLabel={searchMode ? '検索を解除' : undefined}
              onAction={searchMode ? () => router.back() : undefined}
            />
          ) : undefined
        }
      />
    </ScreenBackground>
  );
}
