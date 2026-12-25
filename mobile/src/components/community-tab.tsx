import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CommunityGate } from '@/components/community-gate';
import { SiteWebView } from '@/components/site-web-view';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset } from '@/constants/theme';

/**
 * 콩밭·필기 후기 탭 — 이용 규칙 동의 후 사이트 화면 (앱 모드: 사이트 머리·탭 없이).
 * 아이폰은 떠 있는 유리 탭 막대 밑으로 화면이 이어지게(홈·캘린더처럼) 웹 화면을 바닥까지 두고 안쪽 여백만 줘요.
 * 바닥을 띄워 두면 막대 둘레가 빈 흰 띠로 보이고 목록이 뚝 잘려 보여요.
 */
export function CommunityTab({ path }: { path: string }) {
  const insets = useSafeAreaInsets();
  const bottom = insets.bottom + BottomTabInset;
  const ios = Platform.OS === 'ios';
  return (
    <CommunityGate>
      <ThemedView style={[styles.fill, { paddingTop: insets.top, paddingBottom: ios ? 0 : bottom }]}>
        <SiteWebView path={path} bottomInset={ios ? bottom : 0} />
      </ThemedView>
    </CommunityGate>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
