import { Platform } from 'react-native';

/**
 * 띄어쓰기에서만 줄이 바뀌게 (사이트 word-break: keep-all).
 * 붙어 있어야 하는 글자 사이에 보이지 않는 '붙여 쓰기' 문자(U+2060, Pretendard에 폭 0으로 들어 있음)를 넣어요.
 * - 숫자·로마자와 한글 사이: 모든 기기 ("8개월", "AI가", "0.73%로"가 갈라지지 않게)
 * - 한글과 한글 사이: iOS는 Text의 lineBreakStrategyIOS="hangul-word"가 맡고, 그런 설정이 없는 Android·웹만
 */
const JOIN = '\u2060';
const BETWEEN_HANGUL = /([가-힣])(?=[가-힣])/g;
const BESIDE_HANGUL = /([가-힣])(?=[0-9A-Za-z])|([0-9A-Za-z%])(?=[가-힣])/g;

export const joinWords = (s: string, os: string): string => {
  const joined = s.replace(BESIDE_HANGUL, `$&${JOIN}`);
  return os === 'ios' ? joined : joined.replace(BETWEEN_HANGUL, `$&${JOIN}`);
};

export const keepAll = (s: string): string => joinWords(s, Platform.OS);
