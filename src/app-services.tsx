import NetInfo from '@react-native-community/netinfo';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import React, { createContext, useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';

import { getDatabase } from '@/data/sqlite/database';
import {
  SqliteCatalogRepository,
  SqliteGenreProgressRepository,
  SqlitePreferenceRepository,
  SqliteStudyRecordRepository,
  SqliteWordStateRepository,
} from '@/data/repositories/sqlite-repositories';
import type {
  AudioService,
  CatalogRepository,
  CatalogSyncService,
  GenreProgressRepository,
  PreferenceRepository,
  StudyRecordRepository,
  WordStateRepository,
} from '@/domain/repositories';
import { ExpoAudioService } from '@/services/audio-service';
import { SupabaseCatalogSyncService } from '@/services/catalog-sync-service';
import { StudyActivityService } from '@/services/study-activity-service';
import { colors } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync();

export const queryKeys = {
  genres: ['genres'] as const,
  genre: (id: string) => ['genre', id] as const,
  words: (id: string) => ['words', id] as const,
  review: ['review'] as const,
  records: ['records'] as const,
};

type Services = {
  catalog: CatalogRepository;
  wordStates: WordStateRepository;
  progress: GenreProgressRepository;
  studyRecords: StudyRecordRepository;
  preferences: PreferenceRepository;
  sync: CatalogSyncService;
  audio: AudioService;
  activity: StudyActivityService;
};

const ServicesContext = createContext<Services | null>(null);
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, networkMode: 'always' },
    mutations: { retry: 0 },
  },
});

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
);

async function createServices(): Promise<Services> {
  const { db, assetDirectory } = await getDatabase();
  const catalog = new SqliteCatalogRepository(db);
  const wordStates = new SqliteWordStateRepository(db);
  const progress = new SqliteGenreProgressRepository(db);
  const studyRecords = new SqliteStudyRecordRepository(db);
  const preferences = new SqlitePreferenceRepository(db);
  const audio = new ExpoAudioService();
  await audio.configure();
  const activity = new StudyActivityService(studyRecords, () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.records });
  });
  const sync = new SupabaseCatalogSyncService(db, preferences, assetDirectory);
  return { catalog, wordStates, progress, studyRecords, preferences, sync, audio, activity };
}

export function AppServicesProvider({ children }: { children: React.ReactNode }) {
  const [services, setServices] = useState<Services | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let createdServices: Services | null = null;
    const controller = new AbortController();
    setError(null);
    createServices()
      .then(async (created) => {
        createdServices = created;
        if (!active) {
          created.activity.dispose();
          created.audio.dispose();
          return;
        }
        setServices(created);
        await SplashScreen.hideAsync();
        created.sync
          .checkForUpdates({ signal: controller.signal })
          .then((result) => {
            if (!active || result.status !== 'updated') return;
            setSyncNotice('単語データを更新しました');
            void queryClient.invalidateQueries();
          })
          .catch((reason: unknown) => {
            if (active && !(reason instanceof Error && reason.name === 'AbortError')) {
              setSyncNotice('データ更新を確認できませんでした');
            }
          });
      })
      .catch(async (reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason : new Error('初期化に失敗しました。'));
        await SplashScreen.hideAsync();
      });
    return () => {
      active = false;
      controller.abort();
      createdServices?.activity.dispose();
      createdServices?.audio.dispose();
    };
  }, [attempt]);

  useEffect(() => {
    if (!syncNotice) return;
    const timer = setTimeout(() => setSyncNotice(null), 3_000);
    return () => clearTimeout(timer);
  }, [syncNotice]);

  useEffect(() => {
    if (!services) return;
    const controller = new AbortController();
    const subscription = AppState.addEventListener('change', (state) => {
      services.activity.setAppActive(state === 'active');
      if (state === 'active') {
        void services.sync.checkForUpdates({ signal: controller.signal }).then((result) => {
          if (result.status === 'updated') {
            setSyncNotice('単語データを更新しました');
            void queryClient.invalidateQueries();
          }
        }).catch(() => undefined);
      }
    });
    return () => {
      controller.abort();
      subscription.remove();
    };
  }, [services]);

  const content = useMemo(() => {
    if (!services) return null;
    return <ServicesContext value={services}>{children}</ServicesContext>;
  }, [children, services]);

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 }}>
        <Text selectable style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}>
          データを開けませんでした
        </Text>
        <Text selectable style={{ color: colors.muted, fontSize: 15, textAlign: 'center' }}>
          {error.message}\n既存データは削除していません。
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setAttempt((value) => value + 1)}
          style={{ backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 22 }}
        >
          <Text style={{ color: 'white', fontWeight: '700' }}>再試行</Text>
        </Pressable>
      </View>
    );
  }
  if (!services) return null;
  return (
    <QueryClientProvider client={queryClient}>
      <View style={{ flex: 1 }}>
        {content}
        {syncNotice && (
          <View
            accessibilityLiveRegion="polite"
            style={{ position: 'absolute', left: 24, right: 24, top: 64, borderRadius: 14, backgroundColor: colors.text, paddingHorizontal: 16, paddingVertical: 12 }}>
            <Text style={{ color: 'white', textAlign: 'center', fontWeight: '600' }}>{syncNotice}</Text>
          </View>
        )}
      </View>
    </QueryClientProvider>
  );
}

export function useAppServices() {
  const services = React.use(ServicesContext);
  if (!services) throw new Error('AppServicesProvider is missing.');
  return services;
}
