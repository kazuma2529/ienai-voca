import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Pressable, Text, View } from 'react-native';

import { queryKeys, useAppServices } from '@/app-services';
import { EmptyState } from '@/components/empty-state';
import { JapaneseToggle } from '@/components/japanese-toggle';
import { ScreenBackground } from '@/components/screen-background';
import { SegmentedControl } from '@/components/segmented-control';
import { SymbolIcon } from '@/components/symbol-icon';
import { WordRow } from '@/components/word-row';
import type { WordFilter, WordStatus } from '@/domain/types';
import { useStudyScreen } from '@/hooks/use-study-screen';
import { colors } from '@/theme/tokens';

export function GenreDetailScreen({ genreId }: { genreId: string }) {
  const { catalog, wordStates, preferences, audio } = useAppServices();
  const queryClient = useQueryClient();
  const markActivity = useStudyScreen();
  const [filter, setFilter] = useState<WordFilter>('all');
  const [showJapanese, setShowJapanese] = useState(true);

  useEffect(() => {
    preferences.get('learning_show_japanese', 'true').then((value) => setShowJapanese(value === 'true')).catch(() => undefined);
  }, [preferences]);

  const genre = useQuery({ queryKey: queryKeys.genre(genreId), queryFn: () => catalog.getGenre(genreId) });
  const words = useQuery({
    queryKey: [...queryKeys.words(genreId), filter],
    queryFn: () => catalog.listGenreWords(genreId, filter),
  });
  const counts = useQuery({
    queryKey: [...queryKeys.words(genreId), 'counts'],
    queryFn: () => catalog.countGenreWords(genreId),
  });
  const updateStatus = useMutation({
    mutationFn: ({ wordId, status }: { wordId: string; status: WordStatus }) => wordStates.setStatus(wordId, status),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.words(genreId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.review }),
        queryClient.invalidateQueries({ queryKey: queryKeys.records }),
      ]);
    },
  });

  const chooseStatus = (wordId: string) => {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: '単語の状態',
        options: ['キャンセル', '未登録に戻す', '微妙', '苦手'],
        cancelButtonIndex: 0,
      },
      (index) => {
        const status: WordStatus | null = index === 1 ? 'none' : index === 2 ? 'uncertain' : index === 3 ? 'difficult' : null;
        if (status) updateStatus.mutate({ wordId, status });
      },
    );
  };

  const currentGenre = genre.data;
  return (
    <ScreenBackground>
      <FlatList
        data={words.data ?? []}
        keyExtractor={(word) => word.id}
        contentInsetAdjustmentBehavior="automatic"
        onScrollBeginDrag={markActivity}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32, gap: 10 }}
        ListHeaderComponent={
          <View style={{ gap: 18, paddingBottom: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="戻る"
                onPress={() => router.back()}
                style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}
              >
                <SymbolIcon name="chevron.left" color={colors.primary} size={24} weight="bold" />
              </Pressable>
              <Text style={{ fontSize: 45 }}>{currentGenre?.imageEmoji ?? '📘'}</Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text selectable style={{ color: colors.text, fontSize: 23, lineHeight: 30, fontWeight: '800' }}>
                  {currentGenre?.nameJa ?? 'ジャンル'}
                </Text>
                <Text selectable style={{ color: colors.muted, fontSize: 13, lineHeight: 18 }}>
                  {currentGenre?.descriptionJa ?? ''}
                </Text>
              </View>
            </View>
            <SegmentedControl
              accessibilityLabel="単語の絞り込み"
              value={filter}
              onChange={(value) => {
                markActivity();
                setFilter(value);
              }}
              items={[
                { label: 'すべて', value: 'all', count: counts.data?.all },
                { label: '微妙', value: 'uncertain', count: counts.data?.uncertain },
                { label: '苦手', value: 'difficult', count: counts.data?.difficult },
              ]}
            />
            <JapaneseToggle
              value={showJapanese}
              onChange={(value) => {
                markActivity();
                setShowJapanese(value);
                void preferences.set('learning_show_japanese', String(value));
              }}
            />
          </View>
        }
        ListEmptyComponent={
          words.isLoading ? null : (
            <EmptyState title="この区分の単語はありません" message="別の区分を選ぶか、単語を仕分けしてください。" />
          )
        }
        renderItem={({ item }) => (
          <WordRow
            word={item}
            showJapanese={showJapanese}
            showPosition
            onPlay={() => {
              markActivity();
              audio.play(item.audioUri).catch((error: Error) => Alert.alert('音声を再生できません', error.message));
            }}
            onOpenStatusMenu={() => chooseStatus(item.id)}
            onStatusChange={(status) => updateStatus.mutate({ wordId: item.id, status })}
          />
        )}
      />
    </ScreenBackground>
  );
}
