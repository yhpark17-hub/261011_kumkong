import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CommunityGate } from '@/components/community-gate';
import { SiteWebView } from '@/components/site-web-view';
import { ThemedView } from '@/components/themed-view';

/** 금콩 웹 화면 한 장 — 매거진 글·점심 3문제·정책 페이지 등 (path = 사이트 경로) */
export default function WebScreen() {
  const { path, title } = useLocalSearchParams<{ path?: string; title?: string }>();
  const insets = useSafeAreaInsets();
  // 사이트 안 경로만 (바깥 주소는 브라우저로 열어요)
  const safePath = path && path.startsWith('/') && !path.startsWith('//') ? path : '/';
  // 알림에서 바로 온 필기 후기도 이용 규칙 동의를 먼저
  const community = safePath.startsWith('/reviews');
  const view = <SiteWebView path={safePath} />;
  return (
    <ThemedView style={[styles.fill, { paddingBottom: insets.bottom }]}>
      <Stack.Screen options={{ title: title ?? '금콩' }} />
      {community ? <CommunityGate>{view}</CommunityGate> : view}
    </ThemedView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
