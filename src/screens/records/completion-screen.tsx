import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useNavigation } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { queryKeys, useAppServices } from '@/app-services';
import { GenreGrid } from '@/components/genre-grid';
import { ScreenBackground } from '@/components/screen-background';
import { SymbolIcon } from '@/components/symbol-icon';
import { colors } from '@/theme/tokens';

function sameSet(left: ReadonlySet<string>, right: ReadonlySet<string>) {
  return left.size === right.size && [...left].every((value) => right.has(value));
}

export function CompletionScreen() {
  const { catalog, progress } = useAppServices();
  const queryClient = useQueryClient();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [searchVisible, setSearchVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [initial, setInitial] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const allowLeave = useRef(false);
  const dirty = !sameSet(initial, selected);

  const genres = useQuery({
    queryKey: [...queryKeys.genres, 'completion', query],
    queryFn: () => catalog.listGenres(query, 'recommended'),
  });
  useEffect(() => {
    progress.listCompletedIds().then((ids) => {
      const values = new Set(ids);
      setInitial(values);
      setSelected(new Set(values));
    }).catch(() => undefined);
  }, [progress]);

  useEffect(() => {
    return navigation.addListener('beforeRemove', (event) => {
      if (!dirty || allowLeave.current) return;
      event.preventDefault();
      Alert.alert('変更を破棄しますか？', '登録を完了していない変更があります。', [
        { text: 'キャンセル', style: 'cancel' },
        { text: '破棄', style: 'destructive', onPress: () => navigation.dispatch(event.data.action) },
      ]);
    });
  }, [dirty, navigation]);

  const save = useMutation({
    mutationFn: () => progress.saveCompletedIds(selected),
    onSuccess: async () => {
      allowLeave.current = true;
      setInitial(new Set(selected));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.genres }),
        queryClient.invalidateQueries({ queryKey: queryKeys.records }),
      ]);
      router.back();
    },
  });

  const header = useMemo(
    () => (
      <View style={{ gap: 16, paddingBottom: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="戻る" onPress={() => router.back()} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <SymbolIcon name="chevron.left" color={colors.primary} size={23} weight="bold" />
          </Pressable>
          <Text selectable style={{ color: colors.text, fontSize: 24, fontWeight: '800' }}>達成ジャンルを登録</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="ジャンルを検索" onPress={() => setSearchVisible((value) => !value)} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
            <SymbolIcon name={searchVisible ? 'xmark' : 'magnifyingglass'} color={colors.primary} size={23} weight="semibold" />
          </Pressable>
        </View>
        <Text selectable style={{ color: colors.muted, fontSize: 14, textAlign: 'center' }}>達成したジャンルにチェックを入れてください</Text>
        {searchVisible && (
          <TextInput
            value={query}
            onChangeText={setQuery}
            autoFocus
            returnKeyType="search"
            placeholder="ジャンル名を検索"
            placeholderTextColor="#93A1B1"
            style={{ minHeight: 48, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 15, fontSize: 16, color: colors.text }}
          />
        )}
      </View>
    ),
    [query, searchVisible],
  );

  return (
    <ScreenBackground>
      <GenreGrid
        genres={genres.data ?? []}
        header={header}
        selectable
        selectedIds={selected}
        footer={<View style={{ height: 174 + insets.bottom }} />}
        onPress={(genre) => {
          setSelected((current) => {
            const next = new Set(current);
            if (next.has(genre.id)) next.delete(genre.id);
            else next.add(genre.id);
            return next;
          });
        }}
      />
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 86 + insets.bottom }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="登録を完了"
          disabled={save.isPending}
          onPress={() => save.mutate()}
          style={({ pressed }) => ({ minHeight: 58, borderRadius: 29, backgroundColor: pressed ? colors.primaryDark : colors.primary, alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 16px rgba(8, 125, 218, 0.25)', opacity: save.isPending ? 0.65 : 1 })}
        >
          <Text style={{ color: 'white', fontSize: 20, fontWeight: '800' }}>{save.isPending ? '保存中…' : '登録を完了'}</Text>
        </Pressable>
      </View>
    </ScreenBackground>
  );
}
