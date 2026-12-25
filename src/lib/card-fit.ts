import { proseStrings, deckGlosser, summaryChunks, type GlossPart } from "./news-gloss";
import type { NewsCard } from "./news-cards";
import type { NewsItem } from "./news-meta";

/**
 * 카드뉴스 글씨 배율 — 한 묶음의 카드는 가장 긴 장에 높이를 맞추니, 글이 짧은 장은 아래가 비어 보여요.
 * 글 길이로 카드 높이를 어림해서, 남는 만큼 글씨를 키울 배율(1 = 그대로)을 장마다 정해요.
 * 그래도 남는 높이는 화면에서 그림 칸이 조금 늘어나고 글이 세로 가운데로 가며 채워요.
 * 웹(StoryLetter·NewsDeck)과 앱(app-briefing → cards.tsx)이 같은 값을 써요.
 */

/** 글자 너비 어림 (em) — 프리텐다드에서 한글은 0.87쯤, 숫자·로마자는 0.6쯤, 빈칸·문장부호는 0.25쯤 */
export function em(text: string): number {
  let w = 0;
  for (const ch of text) w += /[\s.,·'"’‘“”:;!()[\]|]/.test(ch) ? 0.26 : /[ -~]/.test(ch) ? 0.6 : 0.88;
  return w;
}

/** 낱말 단위로 줄을 바꿨을 때 줄 수 (화면의 word-break: keep-all 과 같은 방식) */
function lineCount(text: string, size: number, width: number): number {
  let lines = 1;
  let x = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const w = em(word) * size;
    const gap = x ? 0.26 * size : 0;
    if (x && x + gap + w > width) {
      lines++;
      x = w;
    } else x += gap + w;
    // 한 줄보다 긴 낱말은 끊겨요
    while (x > width) {
      lines++;
      x -= width;
    }
  }
  return lines;
}

interface Block {
  text: string;
  size: number;
  /** 줄 높이 ÷ 글자 크기 */
  leading: number;
  /** 카드 안쪽 폭에서 더 빼는 폭 */
  inset?: number;
}

interface Shape {
  /** 그림·도표 칸 높이 ÷ 카드 폭 (0 = 없음) */
  art: number;
  /** 여백·이름표처럼 글씨 배율과 상관없는 높이 */
  fixed: number;
  /** 위아래로 쌓이는 글 */
  blocks: Block[];
  /** 나란히 놓인 글 — 가장 긴 쪽만 높이에 들어가요 */
  columns?: Block[][];
  /** 배율 한도 */
  max: number;
}

/** 카드 안쪽 좌우 여백 */
const PAD = 40;
const MIN_RATIO = 1.25;
/** 글씨를 키운 뒤에도 남겨 두는 높이 (어림이 빗나가도 카드가 더 길어지지 않게) */
const AIR = 26;
const STEP = 0.04;

const plain = (parts: GlossPart[]) => parts.map((p) => (typeof p === "string" ? p : `(${p.gloss})`)).join("");

function height(s: Shape, width: number, scale: number): number {
  const sum = (blocks: Block[]) => blocks.reduce((h, b) => h + (b.text ? lineCount(b.text, b.size * scale, width - PAD - (b.inset ?? 0)) * b.size * scale * b.leading : 0), 0);
  return s.art * width + s.fixed + sum(s.blocks) + Math.max(0, ...(s.columns ?? []).map(sum));
}

/** 그림 칸 높이 ÷ 폭 — 글이 길면 낮아요 (그림 이야기 StoryLetter · 예전 카드 NewsDeck 이 조금 달라요) */
const artOf = (has: boolean, classic: boolean, length: number, long: number) => (!has ? 0 : classic ? (length > 90 ? 0.46 : 0.6) : length > long ? 0.5 : 0.6);

function cardShape(c: NewsCard, art: boolean, classic: boolean, prose: string[]): Shape {
  const title = (text: string): Block => ({ text, size: 19, leading: 1.38 });
  const body = (text: string): Block => ({ text, size: 15, leading: 1.68 });
  const roomy = art ? 1.24 : 1.44;
  switch (c.type) {
    case "background":
    case "text":
      return { art: artOf(art, classic, c.text.length, 120), fixed: 71, blocks: [title(c.title), body(prose[0])], max: roomy };
    case "term":
      return { art: artOf(art, classic, c.text.length, 120), fixed: 71, blocks: [{ text: c.term, size: 20, leading: 1.38 }, body(prose[0])], max: roomy };
    case "stat":
      return {
        art: artOf(art, classic, c.note.length, 80),
        fixed: 80,
        blocks: [{ text: c.value, size: 39, leading: 1.05 }, { text: c.label, size: 16.5, leading: 1.38 }, { text: prose[0], size: 14.5, leading: 1.63 }],
        max: art ? 1.24 : 1.5,
      };
    case "quote":
      // 예전 카드는 말풍선이 그림 칸 안에 있어요
      if (classic) return { art: 0.74, fixed: 48, blocks: [title(c.name), body(prose[0])], max: 1.2 };
      return {
        art: artOf(art, classic, c.note.length, 80),
        fixed: 77,
        blocks: [{ text: `“${c.text}”`, size: 18, leading: 1.38 }, { text: c.name, size: 14, leading: 1.5 }, body(prose[0])],
        max: roomy,
      };
    case "bars":
    case "change":
      return { art: 0.74, fixed: 71, blocks: [title(c.title), body(prose[0])], max: 1.2 };
    case "flow":
      return { art: 0, fixed: 71 + c.steps.length * 30, blocks: [title(c.title), ...c.steps.map((text) => ({ text, size: 14.5, leading: 1.38, inset: 70 }))], max: 1.28 };
    case "versus": {
      // 두 칸 — 카드 폭의 반에서 칸 안쪽 여백을 뺀 폭
      const column = (name: string, text: string): Block[] => [
        { text: name, size: 18, leading: 1.25, inset: 145 },
        { text, size: 14, leading: 1.63, inset: 145 },
      ];
      return { art: 0, fixed: 111, blocks: [title(c.title)], columns: [column(c.left.name, prose[0]), column(c.right.name, prose[1])], max: 1.32 };
    }
  }
}

export interface DeckArts {
  /** 사이 장마다 그림이 있는지 (장 순서대로) */
  cards: boolean[];
  /** '왜 중요할까' 장에 그림이 있는지 */
  point: boolean;
}

/**
 * 기사 한 건의 장마다 글씨 배율 — [표지, 사이 장…, 왜 중요할까] (deckSize 와 같은 차례).
 * arts = 그림 이야기의 그날 그림이 있는 장 (null = 장마다 그림이 있는 예전 카드).
 * width = 카드 폭(px). 웹 휴대폰 281, 넓은 화면 330, 앱 300.
 */
export function deckFit(n: NewsItem, arts: DeckArts | null, width: number): number[] {
  const classic = !arts;
  const pointArt = arts ? arts.point : true;
  const gloss = deckGlosser(n);
  const prose = (texts: string[]) => {
    const g = gloss(texts);
    return texts.map((t) => plain(g.r(t)));
  };
  const cover = n.takeaway || n.title;
  const shapes: Shape[] = [{ art: 0.66, fixed: 98, blocks: [{ text: prose([cover])[0], size: 18, leading: 1.48 }], max: 1.34 }];
  if (n.cards.length) n.cards.forEach((c, i) => shapes.push(cardShape(c, arts ? Boolean(arts.cards[i]) : true, classic, prose(proseStrings(c)))));
  else for (const t of summaryChunks(n.summary)) shapes.push({ art: 0.6, fixed: 55, blocks: [{ text: prose([t])[0], size: 15, leading: 1.7 }], max: 1.24 });
  if (n.point) shapes.push({ art: pointArt ? 0.52 : 0, fixed: 80, blocks: [{ text: prose([n.point])[0], size: 15, leading: 1.7 }], max: pointArt ? 1.24 : 1.44 });

  const target = Math.max(width * MIN_RATIO, ...shapes.map((s) => height(s, width, 1))) - AIR;
  return shapes.map((s) => {
    let scale = 1;
    for (let next = 1 + STEP; next <= s.max + 1e-9; next += STEP) {
      if (height(s, width, next) > target) break;
      scale = next;
    }
    return Math.round(scale * 100) / 100;
  });
}
