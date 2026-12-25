import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import type { AppBadge, AppPic, AppSlide, AppText, DeckTheme } from '@/api/briefing';
import { Colors, Fonts } from '@/constants/theme';
import { keepAll } from '@/lib/keep-all';

/**
 * 카드뉴스 한 장 — 사이트 NewsDeck.tsx의 카드 모양을 옮김.
 * 브리핑은 다크 모드에서도 밝은 종이처럼 (사이트 .theme-light와 같음).
 * 한 묶음은 가장 긴 장에 높이를 맞춰요 — 짧은 장은 서버가 준 배율(fit)만큼 글씨를 키우고,
 * 그래도 남는 높이는 그림 칸이 조금 늘어나고 글이 세로 가운데로 가며 채워요.
 */
const P = Colors.light;
const MUTED_BAR = '#c3ccd9';

/** 글씨를 배율만큼 */
const zoom = (st: TextStyle, fit: number): TextStyle =>
  fit === 1 ? st : { ...st, fontSize: (st.fontSize ?? 15) * fit, ...(st.lineHeight ? { lineHeight: st.lineHeight * fit } : null) };

/**
 * 위는 분야 색, 아래로 갈수록 흰색에 가까워지는 바탕 — reach는 흰색이 되는 자리(카드 높이의 몇 배).
 * LinearGradient의 locations는 0~1만 돼요. 1을 넘기면 아이폰은 바탕을 못 그려 까맣게 나와서, 아래 끝의 색을 미리 섞어 줘요.
 */
const fade = (hex: string, reach: number): [string, string] => {
  const mixed = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(v + (255 - v) / reach).toString(16).padStart(2, '0');
  });
  return [hex, `#${mixed.join('')}`];
};

/** 그림이 가장 크게 늘어나는 높이 ÷ 카드 폭 — 더 늘리면 그림 양옆이 잘려요 */
const COVER_CAP = 0.78;
const ART_CAP = 0.74;

/** 그림 칸 높이 — 원래 비율(가로 ÷ 세로)에서 시작해 남는 높이를 글 칸과 나눠 가져요 */
const grow = (width: number, ratio: number, cap = ART_CAP): ViewStyle => ({ height: width / ratio, flexGrow: 1, flexShrink: 0, maxHeight: Math.max(width / ratio, width * cap) });
/** 도표 칸 — 도표는 커져도 잘리지 않으니 더 많이 */
const growChart = (width: number): ViewStyle => ({ height: (width * 3.7) / 5, flexGrow: 3, flexShrink: 0 });

/** 글자 너비 어림 (글자 크기의 몇 배) — 큰 숫자를 한 줄에 담을 때 */
const emWidth = (text: string) => [...text].reduce((w, ch) => w + (/[\s.,·]/.test(ch) ? 0.28 : /[ -~]/.test(ch) ? 0.62 : 0.9), 0);

/** 글 + (괄호 풀이) — 풀이는 조금 작고 흐리게 */
export function Rich({ text, style }: { text: AppText; style: TextStyle | TextStyle[] }) {
  const size = StyleSheet.flatten(style)?.fontSize ?? 15;
  return (
    <Text style={style} lineBreakStrategyIOS="hangul-word">
      {text.map((p, i) =>
        typeof p === 'string' ? (
          keepAll(p)
        ) : (
          <Text key={i} style={{ fontSize: size * 0.88, fontFamily: Fonts.medium, color: P.inkMute }}>
            ({keepAll(p.gloss)})
          </Text>
        ),
      )}
    </Text>
  );
}

function Pic({ pic, height = '92%' }: { pic: AppPic; height?: `${number}%` }) {
  if (pic.art)
    return <Image source={pic.url} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />;
  return (
    <>
      <Image
        source={pic.url}
        style={[styles.pic, { height }]}
        contentFit="contain"
        contentPosition="bottom"
        transition={150}
        accessibilityIgnoresInvertColors
      />
      {pic.credit ? <Text style={styles.credit}>{pic.credit}</Text> : null}
    </>
  );
}

function Kicker({ children, color, style }: { children: string; color: string; style?: object }) {
  return (
    <View style={[styles.kicker, style]}>
      <Text style={[styles.kickerText, { color }]}>{children}</Text>
    </View>
  );
}

/** 카드 위쪽 그림 칸 — 분야 색 바탕 + 이름표 */
function Panel({
  theme,
  kicker,
  size,
  children,
}: {
  theme: DeckTheme;
  kicker?: string;
  size: ViewStyle;
  children?: ReactNode;
}) {
  return (
    <LinearGradient colors={fade(theme.panel, 1.35)} style={[styles.panel, size]}>
      {kicker && <Kicker color={theme.accent}>{kicker}</Kicker>}
      {children}
    </LinearGradient>
  );
}

/** 글이 길면 그림 칸을 낮춰요 (사이트와 같은 기준은 서버가 compact로 알려 줌) */
const panelRatio = (compact: boolean) => (compact ? 5 / 2.3 : 5 / 3);

/** 그날 그린 그림이거나 그림이 없는 장(그림 이야기 아침판) — 이름표를 그림 위가 아니라 글 위에 붙여요 (사이트 StoryLetter와 같게) */
const kickerInText = (pic: AppPic | null) => !pic || pic.art === true;

/** 그림 위 표시 하나 (사이트 StoryLetter Badge) — 국기·지수 시세·기관 로고·짧은 메모 */
function Badge({ b }: { b: AppBadge }) {
  switch (b.kind) {
    case 'flag':
      return (
        <View style={[styles.badge, styles.badgeLight]}>
          <View style={styles.flag}>
            <SvgXml xml={b.svg} width={15 * b.aspect} height={15} />
          </View>
          <Text style={styles.badgeText}>{b.label}</Text>
        </View>
      );
    case 'ticker':
      // 우리 시세판처럼 오름은 빨강·내림은 파랑
      return (
        <View style={[styles.badge, styles.badgeDark]}>
          <Text style={[styles.badgeText, styles.badgeOnDark]}>{b.label}</Text>
          <Text style={[styles.badgeText, { color: b.up ? '#ff9db0' : '#9db8ff' }]}>
            {b.up ? '▲' : '▼'} {b.value}
          </Text>
        </View>
      );
    case 'logo':
      return (
        <View style={[styles.badge, styles.badgeLight]}>
          {b.mark ? <Image source={b.url} style={styles.markLogo} contentFit="contain" /> : <WordLogo url={b.url} />}
          {b.label ? <Text style={styles.badgeText}>{b.label}</Text> : null}
        </View>
      );
    case 'logos':
      return (
        <View style={[styles.badge, styles.badgeLight]}>
          <View style={styles.logoStack}>
            {b.urls.map((u, i) => (
              <Image key={u} source={u} style={[styles.stackLogo, i > 0 && styles.stackOverlap]} contentFit="contain" />
            ))}
          </View>
          <Text style={styles.badgeText}>{b.label}</Text>
        </View>
      );
    case 'note':
      return (
        <View style={[styles.badge, styles.badgeLight]}>
          <View style={styles.noteDot} />
          <Text style={styles.badgeText}>{b.label}</Text>
        </View>
      );
  }
}

/** 글자 로고 — 원래 비율대로 낮고 길게 (최대 96) */
function WordLogo({ url }: { url: string }) {
  const [aspect, setAspect] = useState(3);
  return (
    <Image
      source={url}
      style={{ height: 14, width: Math.min(96, 14 * aspect) }}
      contentFit="contain"
      onLoad={(e) => {
        if (e.source.width && e.source.height) setAspect(e.source.width / e.source.height);
      }}
    />
  );
}

/** 그림 아래 오른편에 붙는 표시 줄 */
function Badges({ badges }: { badges?: AppBadge[] }) {
  if (!badges?.length) return null;
  return (
    <View style={styles.badges} pointerEvents="none">
      {badges.map((b, i) => (
        <Badge key={i} b={b} />
      ))}
    </View>
  );
}

/** 그림 칸 — 예전 그림은 분야 색 바탕 위에 이름표와 함께, 그날 그림은 칸을 꽉 채워서(표시와 함께), 그림이 없는 장은 칸 없이 */
function PicPanel({ pic, theme, kicker, size, badges }: { pic: AppPic; theme: DeckTheme; kicker: string; size: ViewStyle; badges?: AppBadge[] }) {
  if (pic.art)
    return (
      <View style={[styles.panel, styles.artPanel, size]}>
        <Pic pic={pic} />
        <Badges badges={badges} />
      </View>
    );
  return (
    <Panel theme={theme} kicker={kicker} size={size}>
      <Pic pic={pic} />
    </Panel>
  );
}

/** 글 위 이름표 (그림 칸에 이름표가 없을 때만) */
function TextKicker({ pic, color, bg, children }: { pic: AppPic; color: string; bg: string; children: string }) {
  return kickerInText(pic) ? (
    <Kicker color={color} style={[styles.inlineKicker, styles.textKicker, { backgroundColor: bg }]}>
      {children}
    </Kicker>
  ) : null;
}

/** 글 카드 — 위에 그림, 아래 글. 그림이 없는 장은 흐름 카드처럼 옅은 바탕에 글을 크게 가운데로 */
function PicCard({
  pic,
  theme,
  kicker,
  ratio,
  width,
  badges,
  children,
}: {
  pic: AppPic | null;
  theme: DeckTheme;
  kicker: string;
  ratio: number;
  width: number;
  badges?: AppBadge[];
  children: ReactNode;
}) {
  if (!pic) return <PlainCard tint={theme.panel} color={theme.accent} kicker={kicker}>{children}</PlainCard>;
  return (
    <Shell>
      <PicPanel pic={pic} theme={theme} kicker={kicker} size={grow(width, ratio)} badges={badges} />
      <Caption>
        <TextKicker pic={pic} color={theme.accent} bg={theme.panel}>
          {kicker}
        </TextKicker>
        {children}
      </Caption>
    </Shell>
  );
}

/** 그림 없는 글 카드 */
function PlainCard({ tint, color, kicker, children }: { tint: string; color: string; kicker: string; children: ReactNode }) {
  return (
    <LinearGradient colors={fade(tint, 1.2)} style={styles.shell}>
      <View style={styles.flowHead}>
        <Kicker color={color} style={styles.inlineKicker}>
          {kicker}
        </Kicker>
      </View>
      <View style={[styles.caption, styles.plainCaption]}>{children}</View>
    </LinearGradient>
  );
}

/** 그날 그림 칸 높이 — 사이트 PicCard처럼 글이 길면 낮게 */
const artRatio = (pic: AppPic | null, compact: boolean) => (pic?.art ? (compact ? 5 / 2.5 : 5 / 3) : panelRatio(compact));

function Shell({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.shell, style]}>{children}</View>;
}

function Caption({ children }: { children: ReactNode }) {
  return <View style={styles.caption}>{children}</View>;
}

const Head = ({ children, fit }: { children: string; fit: number }) =>
  children ? (
    <Text style={zoom(styles.head, fit)} lineBreakStrategyIOS="hangul-word">
      {keepAll(children)}
    </Text>
  ) : null;

/** fit = 글씨 배율, width = 카드 폭 */
export function Slide({ s, theme, sectionLabel, fit, width }: { s: AppSlide; theme: DeckTheme; sectionLabel: string; fit: number; width: number }) {
  switch (s.kind) {
    case 'cover':
      return <Cover s={s} theme={theme} sectionLabel={sectionLabel} fit={fit} width={width} />;
    case 'background':
    case 'text':
      return (
        <PicCard pic={s.pic} theme={theme} kicker={s.kind === 'background' ? '알고 가기' : '쉽게 말하면'} ratio={artRatio(s.pic, s.compact)} width={width} badges={s.badges}>
          <Head fit={fit}>{s.title}</Head>
          <Rich text={s.text} style={zoom(styles.body, fit)} />
        </PicCard>
      );
    case 'stat':
      return (
        <PicCard pic={s.pic} theme={theme} kicker="숫자로 보기" ratio={artRatio(s.pic, s.compact)} width={width} badges={s.badges}>
          <Text
            style={[zoom(styles.statValue, Math.min(fit, Math.max(0.7, (width - 40) / emWidth(s.value) / 40))), { color: theme.accent }]}
            adjustsFontSizeToFit
            numberOfLines={1}>
            {s.value}
          </Text>
          <Text style={zoom(styles.statLabel, fit)} lineBreakStrategyIOS="hangul-word">
            {keepAll(s.label)}
          </Text>
          {s.note.length > 0 && <Rich text={s.note} style={zoom(styles.note, fit)} />}
        </PicCard>
      );
    case 'bars':
      return (
        <Shell>
          <Panel theme={theme} kicker="비교해 보기" size={growChart(width)}>
            <Bars s={s} theme={theme} />
          </Panel>
          <Caption>
            <Head fit={fit}>{s.title}</Head>
            {s.note.length > 0 && <Rich text={s.note} style={zoom(styles.body, fit)} />}
          </Caption>
        </Shell>
      );
    case 'change':
      return (
        <Shell>
          <Panel theme={theme} kicker="무엇이 바뀌었나" size={growChart(width)}>
            <Change s={s} theme={theme} />
          </Panel>
          <Caption>
            <Head fit={fit}>{s.title}</Head>
            {s.note.length > 0 && <Rich text={s.note} style={zoom(styles.body, fit)} />}
          </Caption>
        </Shell>
      );
    case 'flow':
      return (
        <LinearGradient colors={fade(theme.panel, 1.2)} style={styles.shell}>
          <View style={styles.flowHead}>
            <Kicker color={theme.accent} style={styles.inlineKicker}>
              흐름으로 보기
            </Kicker>
            <Head fit={fit}>{s.title}</Head>
          </View>
          <View style={styles.flowList}>
            <View style={[styles.flowLine, { backgroundColor: `${theme.accent}40` }]} />
            {s.steps.map((step, i) => {
              const last = i === s.steps.length - 1;
              return (
                <View key={i} style={styles.flowRow}>
                  <View style={[styles.flowNo, { backgroundColor: last ? theme.deep : theme.accent }]}>
                    <Text style={styles.flowNoText}>{i + 1}</Text>
                  </View>
                  <View style={[styles.flowStep, last ? { backgroundColor: theme.deep } : styles.flowStepPlain]}>
                    <Text style={[zoom(styles.flowStepText, fit), last && { color: P.onPrimary }]} lineBreakStrategyIOS="hangul-word">
                      {keepAll(step)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </LinearGradient>
      );
    case 'term':
      return (
        <PicCard pic={s.pic} theme={theme} kicker="용어 풀이" ratio={artRatio(s.pic, s.compact)} width={width} badges={s.badges}>
          <View style={[styles.termPill, { backgroundColor: s.pic ? theme.panel : '#ffffff' }]}>
            <Text style={[zoom(styles.termText, fit), { color: theme.deep }]} lineBreakStrategyIOS="hangul-word">
              {keepAll(s.term)}
            </Text>
          </View>
          <Rich text={s.text} style={[zoom(styles.body, fit), styles.gapTop]} />
        </PicCard>
      );
    case 'quote':
      // 그림 이야기 — 그날 그림 아래 한마디 (사이트 StoryLetter와 같게)
      if (kickerInText(s.pic))
        return (
          <PicCard pic={s.pic} theme={theme} kicker="한마디" ratio={5 / 3} width={width} badges={s.badges}>
            <Head fit={fit}>{`“${s.text}”`}</Head>
            <Text style={zoom(styles.quoteName, fit)} lineBreakStrategyIOS="hangul-word">
              {keepAll(s.name)}
            </Text>
            {s.note.length > 0 && <Rich text={s.note} style={zoom(styles.body, fit)} />}
          </PicCard>
        );
      return (
        <Shell>
          <Panel theme={theme} kicker="한마디" size={growChart(width)}>
            <View style={styles.quotePic}>
              {s.pic && <Pic pic={s.pic} height="100%" />}
            </View>
            <View style={styles.bubble}>
              <Text style={styles.bubbleText} lineBreakStrategyIOS="hangul-word">
                “{keepAll(s.text)}”
              </Text>
            </View>
          </Panel>
          <Caption>
            <Head fit={fit}>{s.name}</Head>
            {s.note.length > 0 && <Rich text={s.note} style={zoom(styles.body, fit)} />}
          </Caption>
        </Shell>
      );
    case 'versus':
      return (
        <Shell>
          <View style={styles.flowHead}>
            <Kicker color={theme.accent} style={[styles.inlineKicker, { backgroundColor: theme.panel }]}>
              둘을 비교
            </Kicker>
            <Head fit={fit}>{s.title}</Head>
          </View>
          <View style={styles.versus}>
            <Side side={s.left} bg="#eef2f7" color="#273951" fit={fit} />
            <View style={styles.vs}>
              <Text style={styles.vsText}>VS</Text>
            </View>
            <Side side={s.right} bg={theme.panel} color={theme.deep} fit={fit} />
          </View>
        </Shell>
      );
    case 'summary':
      return (
        <Shell>
          <Panel theme={theme} kicker={s.first ? '무슨 일이에요?' : '조금 더 자세히'} size={grow(width, 5 / 3)}>
            <Pic pic={s.pic} />
          </Panel>
          <Caption>
            <Rich text={s.text} style={zoom(styles.long, fit)} />
          </Caption>
        </Shell>
      );
    case 'point': {
      const text = (
        <>
          <Text style={zoom(styles.pointLabel, fit)}>필기·면접 포인트</Text>
          <Rich text={s.text} style={[zoom(styles.long, fit), styles.gapTopSm]} />
        </>
      );
      if (!s.pic)
        return (
          <PlainCard tint="#fff1d6" color={P.lemon} kicker="왜 중요할까">
            {text}
          </PlainCard>
        );
      return (
        <Shell>
          {s.pic.art ? (
            <View style={[styles.panel, styles.artPanel, grow(width, 5 / 2.6)]}>
              <Pic pic={s.pic} />
            </View>
          ) : (
            <LinearGradient colors={['#ffe9bf', '#fff7e8']} style={[styles.panel, grow(width, 5 / 2.5)]}>
              <Kicker color={P.lemon}>왜 중요할까</Kicker>
              <Pic pic={s.pic} height="96%" />
            </LinearGradient>
          )}
          <Caption>
            <TextKicker pic={s.pic} color={P.lemon} bg="#fff1d6">
              왜 중요할까
            </TextKicker>
            {text}
          </Caption>
        </Shell>
      );
    }
  }
}

function Side({ side, bg, color, fit }: { side: { name: string; text: AppText }; bg: string; color: string; fit: number }) {
  return (
    <View style={[styles.side, { backgroundColor: bg }]}>
      <Text style={[zoom(styles.sideName, fit), { color }]} lineBreakStrategyIOS="hangul-word">
        {keepAll(side.name)}
      </Text>
      <Rich text={side.text} style={zoom(styles.sideText, fit)} />
    </View>
  );
}

function Cover({ s, theme, sectionLabel, fit, width }: { s: Extract<AppSlide, { kind: 'cover' }>; theme: DeckTheme; sectionLabel: string; fit: number; width: number }) {
  // 그날 그린 표지 그림은 사이트 StoryLetter 표지와 같은 비율
  const drawn = s.pic?.art === true;
  return (
    <LinearGradient colors={[theme.deep, theme.accent]} start={{ x: 0.3, y: 0 }} end={{ x: 0.9, y: 1.4 }} style={styles.shell}>
      <View style={[styles.panel, drawn && styles.artPanel, drawn ? grow(width, 5 / 3.3, COVER_CAP) : grow(width, 5 / 3)]}>
        {s.photo ? (
          <>
            <Image source={s.photo.url} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            {s.photo.credit ? <Text style={[styles.credit, styles.photoCredit]}>사진 · {s.photo.credit}</Text> : null}
          </>
        ) : s.pic ? (
          <Pic pic={s.pic} height="94%" />
        ) : null}
        <View style={styles.sectionPill}>
          <Text style={styles.sectionPillText}>{sectionLabel}</Text>
        </View>
        <Badges badges={s.badges} />
        {s.org && (
          <View style={styles.orgPill}>
            {s.org.logo ? <Image source={s.org.logo} style={styles.orgLogo} contentFit="contain" /> : null}
            <Text style={styles.orgName}>{s.org.name}</Text>
          </View>
        )}
      </View>
      <View style={styles.coverCaption}>
        <View style={styles.coverBody}>
          <Rich text={s.text} style={zoom(styles.coverText, fit)} />
        </View>
        <Text style={styles.coverHint}>카드 {s.total}장 · 옆으로 넘겨 보세요 ›</Text>
      </View>
    </LinearGradient>
  );
}

/** 세로 막대 비교 — 돈이면 동전 탑(서버가 그린 SVG), 아니면 둥근 막대. 높이는 서버가 계산 */
function Bars({ s, theme }: { s: Extract<AppSlide, { kind: 'bars' }>; theme: DeckTheme }) {
  const valueSize = s.bars.length >= 4 ? 11 : s.bars.length === 3 ? 12 : 14;
  return (
    <View style={styles.chart}>
      {s.bars.map((b, i) => (
        <View key={i} style={styles.barCol}>
          <View style={styles.barArea}>
            {b.coins ? (
              <SvgXml xml={b.coins} width="100%" height="100%" style={StyleSheet.absoluteFill} />
            ) : (
              <View style={[styles.bar, { height: `${b.top}%`, backgroundColor: b.strong ? theme.accent : MUTED_BAR }]} />
            )}
            <Text
              style={[styles.barValue, { bottom: `${b.top}%`, fontSize: valueSize, color: b.strong ? theme.deep : P.inkMute }]}>
              {b.value}
            </Text>
          </View>
          <Text style={[styles.barLabel, b.strong ? styles.barLabelStrong : null]} lineBreakStrategyIOS="hangul-word">
            {keepAll(b.label)}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** 전 → 후 — 줄마다 두 막대(전 회색 · 후 분야색)와 오름·내림 */
function Change({ s, theme }: { s: Extract<AppSlide, { kind: 'change' }>; theme: DeckTheme }) {
  const one = s.rows.length === 1;
  const bar = (pct: number, label: string, after: boolean) => (
    <View style={[styles.changeBar, one ? styles.changeBarOne : null]}>
      <View style={[styles.changeFill, { height: `${pct}%`, backgroundColor: after ? theme.accent : MUTED_BAR }]} />
      <Text
        style={[
          styles.barValue,
          { bottom: `${pct}%`, color: after ? theme.deep : P.inkMute, fontSize: one ? (after ? 17 : 14) : after ? 12 : 10.5 },
        ]}>
        {label}
      </Text>
    </View>
  );
  return (
    <View style={styles.chart}>
      {s.rows.map((r, i) => (
        <View key={i} style={styles.barCol}>
          {r.dir !== 0 ? (
            <View style={[styles.dir, { backgroundColor: r.dir > 0 ? P.ruby : '#2f6fd6' }]}>
              <Text style={styles.dirText}>{r.dir > 0 ? '▲ 오름' : '▼ 내림'}</Text>
            </View>
          ) : null}
          <View style={styles.changePair}>
            {bar(r.fromPct, r.from, false)}
            {bar(r.toPct, r.to, true)}
          </View>
          <Text style={[styles.barLabel, styles.barLabelStrong]} lineBreakStrategyIOS="hangul-word">
            {keepAll(r.label)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: P.canvas,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(28,30,84,0.08)',
  },
  panel: { width: '100%', overflow: 'hidden' },
  pic: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  credit: {
    position: 'absolute',
    right: 8,
    bottom: 4,
    fontSize: 9,
    color: P.inkMute,
    backgroundColor: 'rgba(255,255,255,0.75)',
    paddingHorizontal: 4,
    borderRadius: 3,
    overflow: 'hidden',
  },
  photoCredit: { color: P.onPrimary, backgroundColor: 'rgba(28,30,84,0.5)' },
  kicker: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 1,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  inlineKicker: { position: 'relative', top: 0, left: 0, alignSelf: 'flex-start' },
  textKicker: { marginBottom: 10 },
  badges: { position: 'absolute', right: 10, bottom: 10, left: 10, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#ffffff',
    paddingVertical: 3,
    paddingHorizontal: 9,
    shadowColor: '#2b3a7a',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  badgeLight: { backgroundColor: '#ffffff' },
  badgeDark: { backgroundColor: '#27325f' },
  badgeText: { fontFamily: Fonts.bold, fontSize: 12, lineHeight: 16, color: '#27325f' },
  badgeOnDark: { color: '#ffffff', letterSpacing: 0.5 },
  flag: { borderRadius: 2, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.12)' },
  markLogo: { width: 20, height: 20 },
  logoStack: { flexDirection: 'row' },
  stackLogo: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#ffffff', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(43,58,122,0.15)' },
  stackOverlap: { marginLeft: -6 },
  noteDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#f7a14a' },
  artPanel: { backgroundColor: '#e7ebfd' },
  quoteName: { marginTop: 6, fontFamily: Fonts.semibold, fontSize: 14, lineHeight: 20, color: P.inkMute },
  kickerText: { fontFamily: Fonts.bold, fontSize: 12, lineHeight: 16 },
  caption: { flexGrow: 1, flexShrink: 0, justifyContent: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  plainCaption: { paddingTop: 10, paddingBottom: 28 },
  head: { fontFamily: Fonts.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.4, color: P.ink },
  body: { marginTop: 8, fontFamily: Fonts.regular, fontSize: 15, lineHeight: 25, color: P.inkSecondary },
  long: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 25.5, color: P.ink },
  note: { marginTop: 6, fontFamily: Fonts.regular, fontSize: 14, lineHeight: 23, color: P.inkSecondary },
  gapTop: { marginTop: 12 },
  gapTopSm: { marginTop: 6 },
  statValue: { fontFamily: Fonts.bold, fontSize: 40, lineHeight: 44, letterSpacing: -1 },
  statLabel: { marginTop: 8, fontFamily: Fonts.bold, fontSize: 17, lineHeight: 23, color: P.ink },
  termPill: { alignSelf: 'flex-start', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 },
  termText: { fontFamily: Fonts.bold, fontSize: 21, lineHeight: 29 },
  pointLabel: { fontFamily: Fonts.bold, fontSize: 13, lineHeight: 18, color: P.lemon },
  flowHead: { paddingHorizontal: 20, paddingTop: 16, gap: 10 },
  flowList: { flex: 1, justifyContent: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  flowLine: { position: 'absolute', left: 33, top: 24, bottom: 32, width: 2, borderRadius: 1 },
  flowRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flowNo: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  flowNoText: { fontFamily: Fonts.bold, fontSize: 13, color: P.onPrimary },
  flowStep: { flex: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  flowStepPlain: {
    backgroundColor: P.canvas,
    shadowColor: '#1c1e54',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  flowStepText: { fontFamily: Fonts.semibold, fontSize: 15, lineHeight: 20, color: P.ink },
  quotePic: { position: 'absolute', right: 0, bottom: 0, width: '52%', height: '92%' },
  bubble: {
    position: 'absolute',
    top: 48,
    left: 12,
    maxWidth: '58%',
    backgroundColor: P.canvas,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#1c1e54',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  bubbleText: { fontFamily: Fonts.bold, fontSize: 17, lineHeight: 22, color: P.ink },
  versus: { flex: 1, flexDirection: 'row', alignItems: 'stretch', gap: 6, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
  side: { flex: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 20 },
  sideName: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 23 },
  sideText: { marginTop: 10, fontFamily: Fonts.regular, fontSize: 14, lineHeight: 22, color: P.inkSecondary },
  vs: {
    alignSelf: 'center',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: P.brandDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vsText: { fontFamily: Fonts.bold, fontSize: 11, color: P.onPrimary },
  orgPill: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: P.canvas,
    borderRadius: 999,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 10,
  },
  sectionPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(28,30,84,0.3)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sectionPillText: { fontFamily: Fonts.bold, fontSize: 12, lineHeight: 16, color: P.onPrimary },
  orgLogo: { width: 20, height: 20, borderRadius: 10 },
  orgName: { fontFamily: Fonts.bold, fontSize: 12, color: P.brandDark },
  coverCaption: { flexGrow: 1, flexShrink: 0, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 18 },
  coverBody: { flexGrow: 1, flexShrink: 0, justifyContent: 'center' },
  coverText: { fontFamily: Fonts.bold, fontSize: 19, lineHeight: 27, letterSpacing: -0.4, color: P.onPrimary },
  coverHint: { paddingTop: 12, fontFamily: Fonts.semibold, fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  chart: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 44,
    bottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 6,
  },
  barCol: { flex: 1, minWidth: 0, alignItems: 'center', paddingTop: 20 },
  barArea: { flex: 1, width: '100%' },
  bar: { position: 'absolute', bottom: 0, alignSelf: 'center', width: '58%', maxWidth: 46, borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  // 숫자는 막대보다 넓어도 한 줄로 (사이트 whitespace-nowrap)
  barValue: {
    position: 'absolute',
    left: -48,
    right: -48,
    marginBottom: 6,
    textAlign: 'center',
    fontFamily: Fonts.bold,
    fontVariant: ['tabular-nums'],
  },
  barLabel: { marginTop: 6, textAlign: 'center', fontFamily: Fonts.regular, fontSize: 12, lineHeight: 15, color: P.inkSecondary },
  barLabelStrong: { fontFamily: Fonts.bold, color: P.ink },
  dir: { marginBottom: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  dirText: { fontFamily: Fonts.bold, fontSize: 11, color: P.onPrimary },
  changePair: { flex: 1, width: '100%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 10, paddingTop: 20 },
  changeBar: { height: '100%', width: '36%', maxWidth: 44 },
  changeBarOne: { width: '30%', maxWidth: 72 },
  changeFill: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 9, borderTopRightRadius: 9 },
});
