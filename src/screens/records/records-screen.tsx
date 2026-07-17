import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { queryKeys, useAppServices } from '@/app-services';
import { ScreenBackground } from '@/components/screen-background';
import { SectionHeader } from '@/components/section-header';
import { SymbolIcon } from '@/components/symbol-icon';
import type { RecordSummary } from '@/domain/types';
import { cardShadow, colors, radii } from '@/theme/tokens';

function formatStudyTime(totalSeconds: number) {
  const totalMinutes = Math.floor(totalSeconds / 60);
  return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 };
}

function MetricCard({
  icon,
  title,
  value,
  suffix,
  detail,
}: {
  icon: Parameters<typeof SymbolIcon>[0]['name'];
  title: string;
  value: string | number;
  suffix?: string;
  detail: string;
}) {
  return (
    <View style={{ flex: 1, minHeight: 172, borderRadius: radii.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, boxShadow: cardShadow, padding: 14, gap: 10 }}>
      <SymbolIcon name={icon} color={colors.primary} size={29} weight="semibold" />
      <Text selectable style={{ color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: '700' }}>{title}</Text>
      <Text selectable style={{ color: colors.text, fontSize: 27, lineHeight: 33, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
        {value}<Text style={{ fontSize: 14 }}> {suffix}</Text>
      </Text>
      <Text selectable style={{ color: colors.muted, fontSize: 12, lineHeight: 17 }}>{detail}</Text>
    </View>
  );
}

function ProgressRing({ summary }: { summary: RecordSummary }) {
  const size = 128;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference * (1 - summary.completionRate / 100);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="#DCEAF6" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
        />
      </Svg>
      <Text style={{ color: colors.muted, fontSize: 13 }}>残り</Text>
      <Text style={{ color: colors.text, fontSize: 34, lineHeight: 40, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{summary.remainingGenres}</Text>
      <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>ジャンル</Text>
    </View>
  );
}

function ReviewCountCard({
  label,
  count,
  status,
}: {
  label: string;
  count: number;
  status: 'uncertain' | 'difficult';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.navigate({ pathname: '/review', params: { status } })}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 86,
        borderRadius: 15,
        backgroundColor: pressed ? '#E0F1FF' : colors.primarySoft,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 13,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      })}
    >
      <SymbolIcon name={status === 'uncertain' ? 'questionmark.circle.fill' : 'exclamationmark.circle.fill'} color={colors.primary} size={34} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
        <Text style={{ color: colors.text, fontSize: 25, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{count}<Text style={{ fontSize: 12 }}> 個</Text></Text>
      </View>
      <SymbolIcon name="chevron.right" color={colors.primary} size={18} />
    </Pressable>
  );
}

export function RecordsScreen() {
  const { studyRecords } = useAppServices();
  const summaryQuery = useQuery({ queryKey: queryKeys.records, queryFn: () => studyRecords.getSummary() });
  const summary: RecordSummary = summaryQuery.data ?? {
    streakDays: 0,
    totalStudySeconds: 0,
    completedGenres: 0,
    totalGenres: 0,
    remainingGenres: 0,
    completionRate: 0,
    uncertainWords: 0,
    difficultWords: 0,
    completedPreview: [],
  };
  const studyTime = formatStudyTime(summary.totalStudySeconds);

  return (
    <ScreenBackground>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 36, gap: 22 }}
      >
        <SectionHeader icon="chart.bar.fill" title="記録" subtitle="あなたの学習の成果を確認しましょう" />
        <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 10 }}>
          <MetricCard icon="calendar" title="連続学習日数" value={summary.streakDays} suffix="日" detail="60秒以上で1日" />
          <MetricCard icon="clock.fill" title="合計学習時間" value={`${studyTime.hours}時間`} suffix={`${studyTime.minutes}分`} detail="有効学習時間" />
          <MetricCard icon="trophy.fill" title="達成ジャンル数" value={`${summary.completedGenres} / ${summary.totalGenres}`} detail="全ジャンル中" />
        </View>

        <View style={{ borderRadius: radii.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#CDE3F5', padding: 18, boxShadow: cardShadow, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <ProgressRing summary={summary} />
            <View style={{ flex: 1, gap: 7 }}>
              <Text style={{ color: colors.muted, fontSize: 16 }}>全ジャンル制覇まで</Text>
              <Text selectable style={{ color: colors.text, fontSize: 25, lineHeight: 32, fontWeight: '800' }}>
                あと {summary.remainingGenres} ジャンル！
              </Text>
              <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19 }}>引き続き学習を進めて、全ジャンル制覇を目指しましょう。</Text>
            </View>
          </View>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: '#DCEAF6', overflow: 'hidden' }}>
            <View style={{ width: `${summary.completionRate}%`, height: '100%', backgroundColor: colors.primary, borderRadius: 5 }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.muted, fontVariant: ['tabular-nums'] }}>達成率 {summary.completionRate}%</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/records/completion')}
              style={{ minHeight: 48, borderRadius: 14, backgroundColor: colors.primary, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', gap: 7 }}
            >
              <SymbolIcon name="medal.fill" color="white" size={22} />
              <Text style={{ color: 'white', fontWeight: '800' }}>達成ジャンルを登録</Text>
              <SymbolIcon name="chevron.right" color="white" size={15} />
            </Pressable>
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text selectable style={{ color: colors.text, fontSize: 23, fontWeight: '800' }}>達成ジャンル</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>登録した達成ジャンルの一覧です</Text>
          {summary.completedPreview.length === 0 ? (
            <Pressable onPress={() => router.push('/records/completion')} style={{ padding: 22, borderRadius: radii.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 8 }}>
              <SymbolIcon name="plus.circle.fill" color={colors.primary} size={34} />
              <Text style={{ color: colors.primaryDark, fontWeight: '700' }}>最初の達成ジャンルを登録</Text>
            </Pressable>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {summary.completedPreview.map((genre) => (
                <View key={genre.id} style={{ width: '31%', minHeight: 76, borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 30 }}>{genre.imageEmoji ?? '📘'}</Text>
                  <Text numberOfLines={2} style={{ color: colors.text, fontWeight: '700', flex: 1 }}>{genre.nameJa}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={{ borderRadius: radii.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, boxShadow: cardShadow, padding: 16, gap: 12 }}>
          <Text selectable style={{ color: colors.text, fontSize: 20, fontWeight: '800' }}>復習が必要な単語</Text>
          <Text style={{ color: colors.muted, fontSize: 13 }}>復習タブに反映されるユニーク単語数です</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <ReviewCountCard label="微妙な単語" count={summary.uncertainWords} status="uncertain" />
            <ReviewCountCard label="苦手な単語" count={summary.difficultWords} status="difficult" />
          </View>
        </View>
      </ScrollView>
    </ScreenBackground>
  );
}
