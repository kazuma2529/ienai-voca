import { useLocalSearchParams } from 'expo-router';

import { GenreDetailScreen } from '@/screens/learn/genre-detail-screen';

export default function GenreDetailRoute() {
  const { genreId } = useLocalSearchParams<{ genreId: string }>();
  return <GenreDetailScreen genreId={genreId} />;
}
