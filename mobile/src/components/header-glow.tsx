import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { useColorScheme } from '@/hooks/use-color-scheme';

/** 사이트 components/layout/MeshGlow 의 HeaderGlow 와 같은 값 — [가운데 x, y, 반지름 x, y (머리 크기 대비), 색, 진하기] */
const BLOBS = [
  [0.84, 0.15, 0.42, 0.95, '#b9b9f9', 0.78],
  [0.99, 1, 0.3, 0.85, '#f96bee', 0.42],
  [0.68, 1.15, 0.32, 0.7, '#ffa26b', 0.36],
] as const;

/** 머리 위로 더 칠하는 높이 — 상태 표시줄 뒤와, 당겨서 새로고침할 때 드러나는 곳까지 색이 이어지게 */
const ABOVE = 300;

/** 화면 머리 오른쪽의 옅은 번짐 (보라·분홍·주황). top = 머리 글이 시작하는 높이(상태 표시줄 아래) */
export function HeaderGlow({ width, height, top }: { width: number; height: number; top: number }) {
  const id = useId().replace(/[^\w-]/g, '');
  const dark = useColorScheme() === 'dark';
  const h = height - top;

  return (
    <View pointerEvents="none" style={[styles.box, { height: height + ABOVE, opacity: dark ? 0.35 : 1 }]}>
      <Svg width={width} height={height + ABOVE}>
        <Defs>
          {BLOBS.map(([, , , , color, opacity], i) => (
            <RadialGradient key={color} id={`${id}-${i}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color} stopOpacity={opacity} />
              <Stop offset="0.7" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {BLOBS.map(([x, y, rx, ry, color], i) => (
          <Ellipse key={color} cx={x * width} cy={ABOVE + top + y * h} rx={rx * width} ry={ry * h} fill={`url(#${id}-${i})`} />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', top: -ABOVE, left: 0, right: 0, overflow: 'hidden' },
});
