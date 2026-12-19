import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { nativeRoute } from '@/lib/site-links';

/**
 * 알림이 여는 화면 — 사이트가 보내는 data.path (사이트 src/lib/server/app-push.ts message).
 * 앱 화면이 있으면 그 화면, 없는 매거진 글·필기 후기는 웹 화면. 모르는 경로는 열지 않아요.
 */
function routeFor(path: string): Href | null {
  if (path === '/reviews' || /^\/company\/[\w-]+$/.test(path)) return path as Href;
  const native = nativeRoute(path);
  if (native) return native;
  if (!/^\/(?:magazine|reviews)(?:\/[\w-]+)+$/.test(path)) return null;
  const title = path.startsWith('/reviews') ? '필기 후기' : path.endsWith('/noon') ? '점심 3문제' : '매거진';
  return { pathname: '/web', params: { path, title } };
}

function Router() {
  // 앱이 꺼져 있다가 알림으로 열린 경우까지 — 마지막으로 누른 알림
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!last || last.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const path = last.notification.request.content.data?.path;
    const to = typeof path === 'string' ? routeFor(path) : null;
    if (to) router.push(to);
  }, [last]);
  return null;
}

/** 알림을 누르면 그 소식 화면으로 — Stack 안에 그려서 화면이 준비된 뒤에 이동해요 */
export function NotificationRouter() {
  return Platform.OS === 'ios' || Platform.OS === 'android' ? <Router /> : null;
}
