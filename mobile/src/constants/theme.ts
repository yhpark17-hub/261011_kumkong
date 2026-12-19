/**
 * 금콩 디자인 토큰 — 사이트 src/app/globals.css 값을 그대로 옮김 (색을 바꾸면 양쪽 같이).
 * 2026-12-20: 사이트 6차 '보라 금콩' 색으로 맞춤.
 * 글자 단계는 DESIGN-MOBILE.md 원칙: 제목 700, 본문 16px/400·줄간격 1.6, 보조 500·회색.
 */
import { Platform } from 'react-native';

export const Colors = {
  light: {
    primary: '#533afd',
    primaryDeep: '#4434d4',
    primaryPress: '#2e2b8c',
    primarySoft: '#665efd',
    primarySubdued: '#b9b9f9',
    primaryText: '#4434d4',
    brandDark: '#1c1e54',
    ruby: '#e0245e',
    magenta: '#f96bee',
    lemon: '#8a5a12',
    shadowBlue: '#003770',
    sherbet: '#ffa26b',

    canvas: '#ffffff',
    canvasSoft: '#f3f6fb',
    canvasCream: '#fff6e5',
    hairline: '#e6ebf1',
    hairlineInput: '#d5dce6',

    ink: '#0d253d',
    inkSecondary: '#425466',
    inkMute: '#64748d',
    onPrimary: '#ffffff',

    tagSoftBg: '#efedff',
    tagSoftText: '#4434d4',

    evPosting: '#64748d',
    evPostingSoft: '#eef2f7',
    evDoc: '#e0245e',
    evDocSoft: '#fde9ef',
    evWritten: '#533afd',
    evWrittenSoft: '#efedff',
    evInterview1: '#a8209b',
    evInterview1Soft: '#fdeefc',
    evInterview2: '#8a5a12',
    evInterview2Soft: '#f8eedd',
    evFinal: '#003770',
    evFinalSoft: '#e6eef7',
  },
  dark: {
    primary: '#7a6bff',
    primaryDeep: '#8f82ff',
    primaryPress: '#5b4dea',
    primarySoft: '#9a90ff',
    primarySubdued: '#3a3380',
    primaryText: '#b9b2ff',
    brandDark: '#2c2789',
    ruby: '#ff5c8a',
    magenta: '#f58cf0',
    lemon: '#e2b26a',
    shadowBlue: '#8ab8ec',
    sherbet: '#ffa26b',

    canvas: '#161c33',
    canvasSoft: '#1d2440',
    canvasCream: '#2c2616',
    hairline: '#2a3150',
    hairlineInput: '#3b4468',

    ink: '#eef1f8',
    inkSecondary: '#c9cfdf',
    inkMute: '#9aa3ba',
    onPrimary: '#ffffff',

    tagSoftBg: '#2a2560',
    tagSoftText: '#c9c2ff',

    evPosting: '#a5afc4',
    evPostingSoft: '#222a40',
    evDoc: '#ff7a9c',
    evDocSoft: '#3d1626',
    evWritten: '#a99fff',
    evWrittenSoft: '#262150',
    evInterview1: '#eb94ea',
    evInterview1Soft: '#37173a',
    evInterview2: '#e2b26a',
    evInterview2Soft: '#33280f',
    evFinal: '#8ab8ec',
    evFinalSoft: '#13284a',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type Palette = { readonly [K in ThemeColor]: string };

/** 굵기마다 따로 등록한 Pretendard (fontWeight 대신 family로 굵기를 고름 — Android 구버전 대비) */
export const Fonts = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;

export const FONT_FILES = {
  [Fonts.regular]: require('@/assets/fonts/Pretendard-Regular.otf'),
  [Fonts.medium]: require('@/assets/fonts/Pretendard-Medium.otf'),
  [Fonts.semibold]: require('@/assets/fonts/Pretendard-SemiBold.otf'),
  [Fonts.bold]: require('@/assets/fonts/Pretendard-Bold.otf'),
};

/** 화면 옆 여백 16px (DESIGN-MOBILE.md) */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 24,
  six: 32,
} as const;

export const Radius = { sm: 6, md: 8, lg: 12, xl: 16 } as const;

/** 탭 바 아래로 내용이 가려지지 않게 두는 여백 */
export const BottomTabInset = Platform.select({ ios: 50, android: 80, web: 60 }) ?? 0;
export const MaxContentWidth = 640;
