import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';

import { SymbolIcon } from '@/components/symbol-icon';
import type { LearningWord, ReviewWord, WordStatus } from '@/domain/types';
import { cardShadow, colors, radii } from '@/theme/tokens';

function StatusBadge({ status }: { status: WordStatus }) {
  if (status === 'none') {
    return <SymbolIcon name="circle" color="#D5DEE7" size={30} />;
  }
  const difficult = status === 'difficult';
  return (
    <View
      style={{
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: difficult ? colors.difficult : colors.uncertainSoft,
      }}
    >
      <SymbolIcon
        name={difficult ? 'exclamationmark' : 'questionmark'}
        color={difficult ? 'white' : colors.uncertain}
        size={18}
        weight="bold"
      />
    </View>
  );
}

function SwipeAction({
  label,
  status,
  onPress,
}: {
  label: string;
  status: WordStatus;
  onPress: () => void;
}) {
  const backgroundColor =
    status === 'none' ? colors.success : status === 'uncertain' ? colors.uncertain : colors.difficult;
  const icon = status === 'none' ? 'checkmark.circle.fill' : status === 'uncertain' ? 'questionmark.circle.fill' : 'exclamationmark.circle.fill';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ width: 92, backgroundColor, alignItems: 'center', justifyContent: 'center', gap: 6 }}
    >
      <SymbolIcon name={icon} color="white" size={23} weight="bold" />
      <Text style={{ color: 'white', fontWeight: '800' }}>{label}</Text>
    </Pressable>
  );
}

export function WordRow({
  word,
  showJapanese,
  showPosition = false,
  onPlay,
  onStatusChange,
  onOpenStatusMenu,
}: {
  word: LearningWord | ReviewWord;
  showJapanese: boolean;
  showPosition?: boolean;
  onPlay: () => void;
  onStatusChange: (status: WordStatus) => void;
  onOpenStatusMenu: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const visibleJapanese = showJapanese || revealed;
  const status = word.status;
  const actions: { label: string; status: WordStatus }[] =
    status === 'uncertain'
      ? [
          { label: 'クリア', status: 'none' },
          { label: '苦手', status: 'difficult' },
        ]
      : status === 'difficult'
        ? [
            { label: 'クリア', status: 'none' },
            { label: '微妙', status: 'uncertain' },
          ]
        : [
            { label: '微妙', status: 'uncertain' },
            { label: '苦手', status: 'difficult' },
          ];

  return (
    <Animated.View
      entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)}
      layout={LinearTransition.duration(200).reduceMotion(ReduceMotion.System)}>
      <ReanimatedSwipeable
        friction={2}
        rightThreshold={44}
        overshootRight={false}
        renderRightActions={() => (
          <View style={{ flexDirection: 'row', overflow: 'hidden', borderRadius: radii.row }}>
            {actions.map((action) => (
              <SwipeAction
                key={action.status}
                label={action.label}
                status={action.status}
                onPress={() => onStatusChange(action.status)}
              />
            ))}
          </View>
        )}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${word.english}、${visibleJapanese ? word.japanese : '日本語は非表示'}、状態 ${status === 'none' ? '未登録' : status === 'uncertain' ? '微妙' : '苦手'}`}
          accessibilityHint="日本語が非表示のときは、タップでこの単語の訳を表示します"
          accessibilityActions={[
            { name: 'activate', label: '日本語を表示または非表示' },
            { name: 'magicTap', label: '状態を選択' },
          ]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'magicTap') onOpenStatusMenu();
            else if (!showJapanese) setRevealed((value) => !value);
          }}
          onPress={() => {
            if (!showJapanese) setRevealed((value) => !value);
          }}
          style={{
            minHeight: 96,
            borderRadius: radii.row,
            borderCurve: 'continuous',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            boxShadow: cardShadow,
            paddingHorizontal: 14,
            paddingVertical: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {showPosition && 'position' in word && (
            <Text style={{ width: 22, color: colors.text, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
              {word.position}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${word.english}の発音を再生`}
            hitSlop={6}
            onPress={(event) => {
              event.stopPropagation();
              onPlay();
            }}
            style={({ pressed }) => ({
              width: 48,
              height: 48,
              borderRadius: 11,
              backgroundColor: pressed ? colors.primaryDark : colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <SymbolIcon name="speaker.wave.2.fill" color="white" size={24} />
          </Pressable>
          <View style={{ flex: 1, gap: 3 }}>
            <Text selectable style={{ color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '800' }}>
              {word.english}
            </Text>
            {visibleJapanese && (
              <Text selectable style={{ color: colors.muted, fontSize: 14, lineHeight: 20 }}>
                {word.japanese}
              </Text>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="単語の状態を変更"
            hitSlop={8}
            onPress={(event) => {
              event.stopPropagation();
              onOpenStatusMenu();
            }}
          >
            <StatusBadge status={status} />
          </Pressable>
        </Pressable>
      </ReanimatedSwipeable>
    </Animated.View>
  );
}
