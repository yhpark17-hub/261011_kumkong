import "server-only";
import { deckFit, type DeckArts } from "../card-fit";
import { amountOf, isMoneyUnit, type NewsCard } from "../news-cards";
import { deckGlosser, deckSize, proseStrings, summaryChunks, type GlossPart, type Glosser } from "../news-gloss";
import {
  NEWS_SECTION_INFO,
  issueLabel,
  issueThumbUrl,
  letterHref,
  letterShareHref,
  newsHref,
  shareImageUrl,
  type BriefingIssue,
  type FlagCode,
  type NewsItem,
  type StoryBadge,
  type StoryItem,
} from "../news-meta";
import { absUrl, contentVersion } from "./app-api";
import { PIC_H, PIC_W, SECTION_THEME, coinStack, deckPics, findOrgs, picPerson, picSvg } from "./card-pics";
import { photoPortrait } from "./thumb-portraits";

/**
 * 앱 아침 브리핑 — 웹 카드뉴스(NewsDeck.tsx)와 같은 계산(그림 고르기·괄호 풀이·막대 높이)으로 장 목록을 만들어요.
 * 앱은 이 장 목록을 그리기만 해요. 그림은 /api/app/v1/pic 에서 PNG로 받아요.
 */

export type AppText = GlossPart[];

/** 그림 위 표시 (웹 StoryLetter Badge) — 국기는 서버가 규격대로 그린 SVG, 로고는 절대 주소 */
export type AppBadge =
  | { kind: "flag"; label: string; svg: string; aspect: number }
  | { kind: "ticker"; label: string; value: string; up: boolean }
  | { kind: "logo"; label: string; url: string; mark: boolean }
  | { kind: "logos"; label: string; urls: string[] }
  | { kind: "note"; label: string };

export interface AppPic {
  url: string;
  /** 가로 ÷ 세로 */
  aspect: number;
  /** 인물 초상 사진 출처 */
  credit?: string;
  person: boolean;
  /** 그날 그린 그림 (그림 이야기 아침판) — 칸을 꽉 채워 그려요 */
  art?: boolean;
}

export type AppSlide =
  | {
      kind: "cover";
      text: AppText;
      total: number;
      pic: AppPic | null;
      photo: { url: string; credit: string } | null;
      org: { name: string; logo?: string } | null;
      badges?: AppBadge[];
    }
  | { kind: "background" | "text"; title: string; text: AppText; pic: AppPic | null; compact: boolean; badges?: AppBadge[] }
  | { kind: "stat"; value: string; label: string; note: AppText; pic: AppPic | null; compact: boolean; badges?: AppBadge[] }
  | { kind: "bars"; title: string; note: AppText; money: boolean; bars: { label: string; value: string; strong: boolean; top: number; coins?: string }[] }
  | { kind: "change"; title: string; note: AppText; rows: { label: string; from: string; to: string; fromPct: number; toPct: number; dir: -1 | 0 | 1 }[] }
  | { kind: "flow"; title: string; steps: string[] }
  | { kind: "term"; term: string; text: AppText; pic: AppPic | null; compact: boolean; badges?: AppBadge[] }
  | { kind: "quote"; text: string; name: string; note: AppText; pic: AppPic | null; badges?: AppBadge[] }
  | { kind: "versus"; title: string; left: { name: string; text: AppText }; right: { name: string; text: AppText } }
  | { kind: "summary"; first: boolean; text: AppText; pic: AppPic }
  | { kind: "point"; text: AppText; pic: AppPic | null };

export interface AppStory {
  id: number;
  no: number;
  section: string;
  sectionLabel: string;
  theme: { accent: string; panel: string; deep: string };
  headline: boolean;
  title: string;
  /** 시간표 칸 이름 */
  short: string;
  slides: AppSlide[];
  /** 장마다 글씨 배율 (lib/card-fit, 웹 카드와 같은 계산) — 글이 짧은 장이 비어 보이지 않게 */
  fit: number[];
  readMore: { url: string; label: string };
  /** 그림 이야기 — 다음 기사로 넘어가는 다리 글 (마지막 기사는 없음) */
  bridge?: { label: string; text: string } | null;
}

/** 그림 이름 → 앱이 받을 PNG 주소 (그림이 바뀌면 v도 바뀌어 새로 받아요) */
function appPic(name: string, accent: string): AppPic {
  const person = picPerson(name);
  if (person) {
    const svg = photoPortrait(person.who)?.svg ?? "";
    return { url: absUrl(`/api/app/v1/pic/${encodeURIComponent(name)}?v=${contentVersion(svg)}`)!, aspect: 480 / 560, credit: person.credit, person: true };
  }
  const v = contentVersion(picSvg(name, accent, "p"));
  return {
    url: absUrl(`/api/app/v1/pic/${encodeURIComponent(name)}?accent=${encodeURIComponent(accent)}&v=${v}`)!,
    aspect: PIC_W / PIC_H,
    person: false,
  };
}

/** 그날 그린 그림 한 장 (웹 StoryLetter의 Art와 같은 파일) */
function artPic(src: string): AppPic {
  return { url: absUrl(src)!, aspect: 5 / 3, person: false, art: true };
}

/**
 * 그림 이야기 아침판의 기사 한 건 몫 — 웹 StoryLetter Chapter와 같은 그림을 써요.
 * nullable = 그림이 없는 장을 그림 없이 그리는 앱(art=1로 부름). 아니면 그 장만 예전 그림으로 채워요(그전 빌드가 깨지지 않게).
 */
export interface StoryArt {
  item: StoryItem;
  pointArt: string;
  nullable: boolean;
  /** 마지막 기사 (다리 글을 안 붙여요) */
  last: boolean;
}

/* 국기 — 웹 StoryLetter Flag와 같은 규격 (비율·별 자리). 앱은 이 SVG를 그대로 그려요 */

/** 오각별 꼭짓점 — 중심·바깥 반지름·한 꼭짓점이 향하는 각(도, 0 = 위) */
function star(cx: number, cy: number, r: number, deg = 0): string {
  return Array.from({ length: 10 }, (_, i) => {
    const a = ((deg + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? r * 0.382 : r;
    return `${(cx + rr * Math.sin(a)).toFixed(3)},${(cy - rr * Math.cos(a)).toFixed(3)}`;
  }).join(" ");
}

function flagSvg(code: FlagCode): { svg: string; aspect: number } {
  const svg = (w: number, h: number, body: string) => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`, aspect: w / h });
  const poly = (points: string, fill: string) => `<polygon points="${points}" fill="${fill}"/>`;
  switch (code) {
    case "us": {
      const stars: string[] = [];
      for (let r = 0; r < 9; r++) for (let c = 0; c < (r % 2 ? 5 : 6); c++) stars.push(poly(star(0.063 * (r % 2 ? 2 * c + 2 : 2 * c + 1), 0.054 * (r + 1), 0.0308), "#ffffff"));
      const stripes = [1, 3, 5, 7, 9, 11].map((i) => `<rect y="${i / 13}" width="1.9" height="${1 / 13}" fill="#ffffff"/>`).join("");
      return svg(1.9, 1, `<rect width="1.9" height="1" fill="#b22234"/>${stripes}<rect width="0.76" height="${7 / 13}" fill="#3c3b6e"/>${stars.join("")}`);
    }
    case "jp":
      return svg(3, 2, `<rect width="3" height="2" fill="#ffffff"/><circle cx="1.5" cy="1" r="0.6" fill="#bc002d"/>`);
    case "cn": {
      const small = [[10, 2], [12, 4], [12, 7], [10, 9]].map(([x, y]) => poly(star(x, y, 1, (Math.atan2(5 - x, -(5 - y)) * 180) / Math.PI), "#ffff00")).join("");
      return svg(30, 20, `<rect width="30" height="20" fill="#ee1c25"/>${poly(star(5, 5, 3), "#ffff00")}${small}`);
    }
    case "eu": {
      const ring = Array.from({ length: 12 }, (_, i) => {
        const a = (i * Math.PI) / 6;
        return poly(star(1.5 + (2 / 3) * Math.sin(a), 1 - (2 / 3) * Math.cos(a), 1 / 9), "#ffcc00");
      }).join("");
      return svg(3, 2, `<rect width="3" height="2" fill="#003399"/>${ring}`);
    }
  }
}

/** 그림 위 표시 → 앱 모양 (웹 Badge와 같은 뜻: 시세는 빨강 오름·파랑 내림, 심볼 로고(-mark)는 동그라미) */
export function appBadges(badges: StoryBadge[]): AppBadge[] {
  return badges.map((b): AppBadge => {
    switch (b.kind) {
      case "flag":
        return { kind: "flag", label: b.label, ...flagSvg(b.code) };
      case "ticker":
        return { kind: "ticker", label: b.label, value: b.value.replace(/^[-+▲▼\s]+/, ""), up: b.dir === "up" };
      case "logo":
        return { kind: "logo", label: b.label, url: absUrl(b.src)!, mark: b.src.endsWith("-mark.png") };
      case "logos":
        return { kind: "logos", label: b.label, urls: b.srcs.map((s) => absUrl(s)!) };
      case "note":
        return { kind: "note", label: b.label };
    }
  });
}

/** 글이 길면 그림 칸을 낮춰요 (웹과 같은 기준) */
const LONG = 90;

/** 동전 탑 상자 (웹 BarsChart와 같은 값) */
const TOWER_H = 200;
const COIN_R = 24;

function barsSlide(c: Extract<NewsCard, { type: "bars" }>, g: Glosser): AppSlide {
  const amounts = c.bars.map((b) => amountOf(b.value));
  const values = amounts.map((a) => a?.n ?? 0);
  const max = Math.max(...values, 0) || 1;
  const money = isMoneyUnit(amounts[0]?.unit ?? "");
  const anyHi = c.bars.some((b) => b.hi);
  return {
    kind: "bars",
    title: c.title,
    note: g.r(c.note),
    money,
    bars: c.bars.map((b, i) => {
      const strong = anyHi ? b.hi : true;
      const ratio = values[i] / max;
      const coins = Math.max(1, Math.round(ratio * 28));
      const top = money ? ((coins * COIN_R * 0.24 + COIN_R * 0.68 + 2) / TOWER_H) * 100 : Math.max(4, ratio * 100);
      return {
        label: b.label,
        value: b.value,
        strong,
        top,
        coins: money
          ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 ${TOWER_H}" preserveAspectRatio="xMidYMax meet">${coinStack(30, TOWER_H - COIN_R * 0.34 - 2, coins, COIN_R, strong)}</svg>`
          : undefined,
      };
    }),
  };
}

function changeSlide(c: Extract<NewsCard, { type: "change" }>, g: Glosser): AppSlide {
  return {
    kind: "change",
    title: c.title,
    note: g.r(c.note),
    rows: c.rows.map((r) => {
      const a = amountOf(r.from)?.n ?? 0;
      const b = amountOf(r.to)?.n ?? 0;
      const max = Math.max(a, b) || 1;
      return {
        label: r.label,
        from: r.from,
        to: r.to,
        fromPct: Math.max(6, (a / max) * 100),
        toPct: Math.max(6, (b / max) * 100),
        dir: a === b ? 0 : b > a ? 1 : -1,
      };
    }),
  };
}

/**
 * 사이 장 하나 — 괄호 풀이는 웹 Middle이 글을 그리는 차례대로 불러요.
 * art = 그림 이야기의 그 장 그림 (undefined = 그림 이야기가 아니라 예전처럼 그림을 골라요, null = 그림 없는 장)
 */
function middleSlide(c: NewsCard, g: Glosser, pic: string, accent: string, art?: AppPic | null): AppSlide {
  const drawn = (fallback: () => AppPic) => (art === undefined ? fallback() : art);
  switch (c.type) {
    case "background":
    case "text":
      return { kind: c.type, title: c.title, text: g.r(c.text), pic: drawn(() => appPic(pic, accent)), compact: c.text.length > LONG };
    case "stat":
      return { kind: "stat", value: c.value, label: c.label, note: g.r(c.note), pic: drawn(() => appPic(pic, accent)), compact: c.note.length > LONG };
    case "bars":
      return barsSlide(c, g);
    case "change":
      return changeSlide(c, g);
    case "flow":
      return { kind: "flow", title: c.title, steps: c.steps };
    case "term":
      return { kind: "term", term: c.term, text: g.r(c.text), pic: drawn(() => appPic(pic, accent)), compact: c.text.length > LONG };
    case "quote": {
      const who = c.who ? `who:${c.who}` : "";
      return { kind: "quote", text: c.text, name: c.name, note: g.r(c.note), pic: drawn(() => appPic(who && picPerson(who) ? who : "podium", accent)) };
    }
    case "versus": {
      const left = { name: c.left.name, text: g.r(c.left.text) };
      return { kind: "versus", title: c.title, left, right: { name: c.right.name, text: g.r(c.right.text) } };
    }
  }
}

/**
 * 기사 한 건 → 장 목록 (표지 → 사이 장 → '왜 중요할까', 웹 NewsDeck과 같은 차례).
 * story가 있으면 그림 이야기 아침판 — 웹 StoryLetter처럼 그날 그린 그림을 쓰고, 그림이 없는 장은 그림 없이.
 */
export function appStory(n: NewsItem, no: number, story?: StoryArt): AppStory {
  if (story) return storySlides(n, no, story);
  const theme = SECTION_THEME[n.section];
  const gloss = deckGlosser(n);
  const pics = deckPics(n);
  const coverText = n.takeaway || n.title;
  const coverGloss = gloss([coverText]);
  const coverPerson = picPerson(pics.cover);
  const org = coverPerson ? findOrgs(n.title, 1)[0] : undefined;
  const slides: AppSlide[] = [
    {
      kind: "cover",
      text: coverGloss.r(coverText),
      total: deckSize(n),
      pic: n.imageUrl ? null : appPic(pics.cover, theme.accent),
      photo: n.imageUrl ? { url: absUrl(n.imageUrl)!, credit: n.imageCredit } : null,
      org: org ? { name: org.name, logo: absUrl(org.logo) } : null,
    },
  ];
  if (n.cards.length) {
    for (const c of n.cards) slides.push(middleSlide(c, gloss(proseStrings(c)), pics.card(c), theme.accent));
  } else {
    summaryChunks(n.summary).forEach((t, i) => {
      slides.push({ kind: "summary", first: i === 0, text: gloss([t]).r(t), pic: appPic(pics.summary(), theme.accent) });
    });
  }
  if (n.point) slides.push({ kind: "point", text: gloss([n.point]).r(n.point), pic: appPic("kong-note", theme.accent) });

  return storyShell(n, no, slides, null);
}

/** 그림 이야기 아침판 기사 한 건 (웹 StoryLetter Chapter) — 표지 그림 → 사이 장(그림은 있는 장만) → 왜 중요할까 */
function storySlides(n: NewsItem, no: number, { item, pointArt, nullable, last }: StoryArt): AppStory {
  const theme = SECTION_THEME[n.section];
  const gloss = deckGlosser(n);
  const pics = deckPics(n);
  const or = (src: string, fallback: () => AppPic): AppPic | null => (src ? artPic(src) : nullable ? null : fallback());
  const coverText = n.takeaway || n.title;
  const slides: AppSlide[] = [
    {
      kind: "cover",
      text: gloss([coverText]).r(coverText),
      total: deckSize(n),
      pic: item.art ? artPic(item.art) : null,
      photo: null,
      org: null,
      badges: appBadges(item.badges ?? []),
    },
  ];
  n.cards.forEach((c, i) => {
    const art = item.cards[i] ?? "";
    const slide = middleSlide(c, gloss(proseStrings(c)), pics.card(c), theme.accent, or(art, () => appPic(pics.card(c), theme.accent)));
    // 웹 PicCard처럼 표시는 그림이 있는 장에만
    const badges = art ? appBadges(item.cardBadges?.[i] ?? []) : [];
    slides.push(badges.length && "pic" in slide ? ({ ...slide, badges } as AppSlide) : slide);
  });
  if (n.point) slides.push({ kind: "point", text: gloss([n.point]).r(n.point), pic: or(pointArt, () => appPic("kong-note", theme.accent)) });
  const drawn = { cards: n.cards.map((_, i) => Boolean(item.cards[i])), point: Boolean(pointArt) };
  return { ...storyShell(n, no, slides, drawn), bridge: last ? null : item.bridge };
}

/** 앱 카드 폭 (아이폰 390 기준) — 글씨 배율을 이 폭으로 어림해요 */
const APP_CARD_W = 300;

function storyShell(n: NewsItem, no: number, slides: AppSlide[], arts: DeckArts | null): AppStory {
  return {
    id: n.id,
    no,
    section: n.section,
    sectionLabel: NEWS_SECTION_INFO[n.section].label,
    theme: SECTION_THEME[n.section],
    headline: n.headline,
    title: n.title,
    short: n.short || n.title,
    slides,
    fit: deckFit(n, arts, APP_CARD_W),
    readMore: n.sourceUrl
      ? { url: n.sourceUrl, label: `자세히 보기${n.sourceName ? ` · ${n.sourceName}` : ""}` }
      : { url: absUrl(newsHref(n.id))!, label: "자세히 보기" },
  };
}

/** 브리핑 표지 그림 — 웹 IssueCover와 같은 규칙 ('brand'면 그림 없이 판 색 표지) */
export function issueCoverUrl(issue: BriefingIssue): string | null {
  const t = issue.thumb;
  if (t.cover === "brand" || (t.cover === "upload" && !t.coverUrl)) return null;
  if (t.cover === "upload") return absUrl(t.coverUrl)!;
  if (t.shareUrl) return absUrl(shareImageUrl(issue))!;
  return absUrl(issueThumbUrl(issue))!;
}

/** 호 정보 (목록·화면 머리 공통) — minutes는 briefingMinutes 결과 */
export function appIssue(issue: BriefingIssue, minutes: number) {
  return {
    id: issue.id,
    date: issue.date,
    edition: issue.edition,
    vol: issue.vol,
    label: issueLabel(issue),
    title: issue.title,
    lede: issue.lede,
    minutes,
    publishedAt: issue.publishedAt,
    cover: issueCoverUrl(issue),
    webUrl: absUrl(letterHref(issue.date, issue.edition))!,
    shareUrl: absUrl(letterShareHref(issue))!,
  };
}
