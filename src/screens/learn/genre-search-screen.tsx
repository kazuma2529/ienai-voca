import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import { GenreListScreen } from '@/screens/learn/genre-list-screen';

export function GenreSearchScreen() {
  const navigation = useNavigation();
  const [query, setQuery] = useState('');

  useEffect(() => {
    navigation.setOptions({
      headerShown: true,
      title: 'ジャンル検索',
      headerShadowVisible: false,
      headerBackButtonDisplayMode: 'minimal',
      headerSearchBarOptions: {
        placeholder: 'ジャンル名や説明を検索',
        hideWhenScrolling: false,
        obscureBackground: false,
        cancelButtonText: 'キャンセル',
        onChangeText: (event: { nativeEvent: { text: string } }) => setQuery(event.nativeEvent.text),
        onCancelButtonPress: () => setQuery(''),
      },
    });
  }, [navigation]);

  return <GenreListScreen query={query} searchMode />;
}
