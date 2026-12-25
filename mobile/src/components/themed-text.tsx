import { Children, type ReactNode } from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { keepAll } from '@/lib/keep-all';

export type ThemedTextProps = TextProps & {
  type?: 'title' | 'section' | 'heading' | 'default' | 'read' | 'small' | 'caption' | 'label';
  themeColor?: ThemeColor;
};

const MUTED = new Set(['small', 'caption']);

/** 글과 숫자로만 된 내용({n}건 같은)은 이어 붙여서, 요소가 섞인 내용은 글 조각마다 */
function keepWords(children: ReactNode): ReactNode {
  const parts = Children.toArray(children);
  if (parts.every((p) => typeof p === 'string' || typeof p === 'number')) return keepAll(parts.join(''));
  return Children.map(children, (p) => (typeof p === 'string' ? keepAll(p) : p));
}

export function ThemedText({ style, type = 'default', themeColor, children, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const color = theme[themeColor ?? (MUTED.has(type) ? 'inkMute' : 'ink')];

  // 낱말 단위로 줄바꿈 (사이트 word-break: keep-all)
  return (
    <Text style={[{ color }, styles[type], style]} lineBreakStrategyIOS="hangul-word" {...rest}>
      {keepWords(children)}
    </Text>
  );
}

const styles = StyleSheet.create({
  /** 화면 제목 */
  title: { fontFamily: Fonts.bold, fontSize: 24, lineHeight: 32, letterSpacing: -0.5 },
  /** 구역 제목 */
  section: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 26, letterSpacing: -0.3 },
  /** 목록·카드 제목 */
  heading: { fontFamily: Fonts.bold, fontSize: 16, lineHeight: 23 },
  default: { fontFamily: Fonts.regular, fontSize: 16, lineHeight: 26 },
  /** 읽는 글 (브리핑·매거진) */
  read: { fontFamily: Fonts.regular, fontSize: 17, lineHeight: 28 },
  small: { fontFamily: Fonts.medium, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: Fonts.medium, fontSize: 12, lineHeight: 16 },
  /** 버튼·칩 글자 */
  label: { fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20 },
});
