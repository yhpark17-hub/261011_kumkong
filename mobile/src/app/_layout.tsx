import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { CatalogProvider } from '@/api/catalog';
import { NotificationRouter } from '@/components/notification-router';
import { Colors, FONT_FILES, Fonts } from '@/constants/theme';
import { AlertsProvider } from '@/hooks/alerts';
import { BlocksProvider } from '@/hooks/blocks';
import { FavoritesProvider } from '@/hooks/favorites';
import { useColorScheme } from '@/hooks/use-color-scheme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  const ready = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  const c = Colors[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, primary: c.primary, background: c.canvas, card: c.canvas, text: c.ink, border: c.hairline },
  };

  return (
    <ThemeProvider value={navTheme}>
      <CatalogProvider>
        <FavoritesProvider>
          <AlertsProvider>
            <BlocksProvider>
              <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
              <Stack
                screenOptions={{
                  headerTintColor: c.primaryText,
                  headerTitleStyle: { fontFamily: Fonts.bold, color: c.ink },
                  headerBackButtonDisplayMode: 'minimal',
                  // 최신 iOS 기본값은 투명한 바라서 내용 윗부분이 바 밑에 깔려요 — 바 아래에서 내용이 시작하게
                  headerTransparent: false,
                }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="companies" options={{ title: '기관 정보' }} />
                <Stack.Screen name="company/[id]" options={{ title: '' }} />
                <Stack.Screen name="briefing" options={{ title: '금콩 브리핑' }} />
                <Stack.Screen name="web" options={{ title: '금콩' }} />
                <Stack.Screen name="settings" options={{ title: '설정' }} />
              </Stack>
              <NotificationRouter />
            </BlocksProvider>
          </AlertsProvider>
        </FavoritesProvider>
      </CatalogProvider>
    </ThemeProvider>
  );
}
