import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, SectionList, Text, View } from 'react-native';

import { queryKeys, useAppServices } from '@/app-services';
import { EmptyState } from '@/components/empty-state';
import { JapaneseToggle } from '@/components/japanese-toggle';
import { ScreenBackground } from '@/components/screen-background';
import { SectionHeader } from '@/components/section-header';
import { SegmentedControl } from '@/components/segmented-control';
import { WordRow } from '@/components/word-row';
import type { StoredWordStatus, WordStatus } from '@/domain/types';
import { useStudyScreen } from '@/hooks/use-study-screen';
import { colors } from '@/theme/tokens';

export function ReviewScreen() {
  const params = useLocalSearchParams<{ status?: string }>();
  const { catalog, wordStates, preferences, audio } = useAppServices();
  const queryClient = useQueryClient();
  const markActivity = useStudyScreen();
  const requestedStatus = params.status === 'difficult' ? 'difficult' : params.status === 'uncertain' ? 'uncertain' : null;
  const [status, setStatus] = useState<StoredWordStatus>(requestedStatus ?? 'uncertain');
  const [showJapanese, setShowJapanese] = useState(true);

  useEffect(() => {
    if (requestedStatus) setStatus(requestedStatus);
  }, [requestedStatus]);
  useEffect(() => {
    Promise.all([
      preferences.get<StoredWordStatus>('review_selected_tab', 'uncertain'),
      preferences.get('review_show_japanese', 'true'),
    ])
      .then(([savedStatus, savedJapanese]) => {
        if (!requestedStatus) setStatus(savedStatus);
        setShowJapanese(savedJapanese === 'true');
      })
      .catch(() => undefined);
  }, [preferences, requestedStatus]);

  const groups = useQuery({
    queryKey: [...queryKeys.review, status],
    queryFn: () => catalog.listReview(status),
  });
  const mutation = useMutation({
    mutationFn: ({ wordId, next }: { wordId: string; next: WordStatus }) => wordStates.setStatus(wordId, next),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.review }),
        queryClient.invalidateQueries({ queryKey: ['words'] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.records }),
      ]);
    },
  });

  const chooseStatus = (wordId: string) => {
    ActionSheetIOS.showActionSheetWithOptions(
      { title: '単語の状態', options: ['キャンセル', '未登録に戻す', '微妙', '苦手'], cancelButtonIndex: 0 },
      (index) => {
        const next: WordStatus | null = index === 1 ? 'none' : index === 2 ? 'uncertain' : index === 3 ? 'difficult' : null;
        if (next) mutation.mutate({ wordId, next });
      },
    );
  };

  const sections = (groups.data ?? []).map((group) => ({
    ...group,
    title: group.genre.nameJa,
    data: group.words,
  }));

  return (
    <ScreenBackground>
      <SectionList
        sections={sections}
        keyExtractor={(word) => word.id}
        contentInsetAdjustmentBehavior="automatic"
        onScrollBeginDrag={markActivity}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32, gap: 10 }}
        ListHeaderComponent={
          <View style={{ gap: 20, paddingBottom: 12 }}>
            <SectionHeader icon="arrow.triangle.2.circlepath" title="復習" subtitle="登録した微妙・苦手の単語をまとめて見直せます" />
            <SegmentedControl
              accessibilityLabel="復習する単語の状態"
              value={status}
              onChange={(value) => {
                markActivity();
                setStatus(value);
                void preferences.set('review_selected_tab', value);
              }}
              items={[
                { label: '微妙', value: 'uncertain' },
                { label: '苦手', value: 'difficult' },
              ]}
            />
            <JapaneseToggle
              value={showJapanese}
              onChange={(value) => {
                markActivity();
                setShowJapanese(value);
                void preferences.set('review_show_japanese', String(value));
              }}
            />
          </View>
        }
        ListEmptyComponent={
          groups.isLoading ? null : (
            <EmptyState
              title={`${status === 'uncertain' ? '微妙' : '苦手'}な単語はありません`}
              message="学ぶタブで気になる単語を仕分けすると、ここへ表示されます。"
              actionLabel="学ぶ"
              onAction={() => router.navigate('/learn')}
            />
          )
        }
        renderSectionHeader={({ section }) => (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, paddingTop: 12, paddingBottom: 4 }}>
            <Text style={{ fontSize: 28 }}>{section.genre.imageEmoji ?? '📘'}</Text>
            <Text selectable style={{ color: colors.text, fontSize: 20, fontWeight: '800', flexShrink: 1 }}>
              {section.title}
            </Text>
            <View style={{ minWidth: 28, height: 28, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.primaryDark, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{section.data.length}</Text>
            </View>
          </View>
        )}
        renderItem={({ item }) => (
          <WordRow
            word={item}
            showJapanese={showJapanese}
            onPlay={() => {
              markActivity();
              audio.play(item.audioUri).catch((error: Error) => Alert.alert('音声を再生できません', error.message));
            }}
            onOpenStatusMenu={() => chooseStatus(item.id)}
            onStatusChange={(next) => mutation.mutate({ wordId: item.id, next })}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />
    </ScreenBackground>
  );
}
