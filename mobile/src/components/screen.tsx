import { type ReactNode, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeaderGlow } from '@/components/header-glow';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  title: string;
  /** 제목 아래 한 줄 설명 */
  desc: string;
  /** 제목 오른쪽 버튼 (설정 등) */
  right?: ReactNode;
  children?: ReactNode;
  /** 당겨서 새로고침 */
  refreshing?: boolean;
  onRefresh?: () => void;
};

/** 탭 화면 공통 틀: 색 번짐 머리(사이트 PageHeader) + 16px 옆 여백 + 탭 바만큼 아래 여백 */
export function Screen({ title, desc, right, children, refreshing = false, onRefresh }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const c = useTheme();
  // 재기 전에는 설명이 한 줄일 때의 높이로 그려 둬요
  const [headHeight, setHeadHeight] = useState(insets.top + 112);

  return (
    <ThemedView style={styles.fill}>
      <ScrollView
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} progressViewOffset={insets.top} />
          ) : undefined
        }
        contentContainerStyle={{ paddingBottom: insets.bottom + BottomTabInset + Spacing.five }}>
        <View
          onLayout={(e) => setHeadHeight(e.nativeEvent.layout.height)}
          style={[styles.head, { paddingTop: insets.top + Spacing.three, borderBottomColor: c.hairline }]}>
          <HeaderGlow width={width} height={headHeight} top={insets.top} />
          <View style={styles.page}>
            <View style={styles.titleRow}>
              <ThemedText type="title">{title}</ThemedText>
              {right}
            </View>
            <ThemedText type="small" themeColor="inkSecondary">
              {desc}
            </ThemedText>
          </View>
        </View>
        <View style={[styles.page, styles.body]}>{children}</View>
      </ScrollView>
    </ThemedView>
  );
}

/** 불러오는 중·실패 안내 (저장해 둔 데이터도 없을 때) */
export function LoadState({ loading, error, onRetry }: { loading: boolean; error: string | null; onRetry: () => void }) {
  const c = useTheme();
  if (loading) {
    return (
      <ThemedText type="small" style={styles.state}>
        일정을 불러오는 중이에요…
      </ThemedText>
    );
  }
  return (
    <View style={styles.stateBox}>
      <ThemedText type="small" style={styles.state}>
        {error ?? '일정을 불러오지 못했어요.'}
      </ThemedText>
      <ThemedText type="label" style={{ color: c.primaryText }} onPress={onRetry} accessibilityRole="button">
        다시 시도
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  head: { paddingBottom: Spacing.four + Spacing.one, borderBottomWidth: StyleSheet.hairlineWidth },
  page: { paddingHorizontal: Spacing.four, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  body: { gap: Spacing.six, paddingTop: Spacing.five },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  state: { textAlign: 'center', paddingVertical: Spacing.six },
  stateBox: { alignItems: 'center', gap: Spacing.two },
});
