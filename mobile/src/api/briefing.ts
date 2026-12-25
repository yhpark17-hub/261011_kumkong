/** 사이트 /api/app/v1/briefing·briefings 응답 모양 (사이트 src/lib/server/app-briefing.ts와 맞춤) */

/** 글 조각 — 글 그대로이거나 전문 용어 뒤에 붙는 (풀이) */
export type AppText = (string | { gloss: string })[];

/** art = 그날 그린 그림 (그림 이야기 아침판) — 칸을 꽉 채워 그려요 */
export type AppPic = { url: string; aspect: number; credit?: string; person: boolean; art?: boolean };

/** 그림 위 표시 (사이트 StoryLetter Badge) — 국기는 서버가 그린 SVG */
export type AppBadge =
  | { kind: 'flag'; label: string; svg: string; aspect: number }
  | { kind: 'ticker'; label: string; value: string; up: boolean }
  | { kind: 'logo'; label: string; url: string; mark: boolean }
  | { kind: 'logos'; label: string; urls: string[] }
  | { kind: 'note'; label: string };

export type AppSlide =
  | {
      kind: 'cover';
      text: AppText;
      total: number;
      pic: AppPic | null;
      photo: { url: string; credit: string } | null;
      org: { name: string; logo?: string } | null;
      badges?: AppBadge[];
    }
  | { kind: 'background' | 'text'; title: string; text: AppText; pic: AppPic | null; compact: boolean; badges?: AppBadge[] }
  | { kind: 'stat'; value: string; label: string; note: AppText; pic: AppPic | null; compact: boolean; badges?: AppBadge[] }
  | {
      kind: 'bars';
      title: string;
      note: AppText;
      money: boolean;
      bars: { label: string; value: string; strong: boolean; top: number; coins?: string }[];
    }
  | {
      kind: 'change';
      title: string;
      note: AppText;
      rows: { label: string; from: string; to: string; fromPct: number; toPct: number; dir: -1 | 0 | 1 }[];
    }
  | { kind: 'flow'; title: string; steps: string[] }
  | { kind: 'term'; term: string; text: AppText; pic: AppPic | null; compact: boolean; badges?: AppBadge[] }
  | { kind: 'quote'; text: string; name: string; note: AppText; pic: AppPic | null; badges?: AppBadge[] }
  | { kind: 'versus'; title: string; left: { name: string; text: AppText }; right: { name: string; text: AppText } }
  | { kind: 'summary'; first: boolean; text: AppText; pic: AppPic }
  | { kind: 'point'; text: AppText; pic: AppPic | null };

export type DeckTheme = { accent: string; panel: string; deep: string };

export type AppStory = {
  id: number;
  no: number;
  section: string;
  sectionLabel: string;
  theme: DeckTheme;
  headline: boolean;
  title: string;
  short: string;
  slides: AppSlide[];
  /** 장마다 글씨 배율 — 글이 짧은 장은 글씨를 키워 빈칸을 줄여요 (사이트 lib/card-fit) */
  fit?: number[];
  readMore: { url: string; label: string };
  /** 그림 이야기 — 다음 기사로 넘어가는 다리 글 */
  bridge?: { label: string; text: string } | null;
};

/** 맺음 '오늘 흐름, 한 번 더' 한 줄 — 기사 id·한 줄·기사 그림 */
export type RecapLine = { id: number; line: string; art: string | null };

export type Edition = 'morning' | 'noon';

export type IssueInfo = {
  id: number;
  date: string;
  edition: Edition;
  vol: number;
  label: string;
  title: string;
  lede: string;
  minutes: number;
  publishedAt: number | null;
  /** 표지 그림 (null = 판 색 표지) */
  cover: string | null;
  webUrl: string;
  shareUrl: string;
};

export type NearIssue = { date: string; edition: Edition; label: string; title: string } | null;

export type BriefingResponse = { issue: IssueInfo; stories: AppStory[]; recap?: RecapLine[]; prev: NearIssue; next: NearIssue };

export type IssueListItem = IssueInfo & {
  count: number;
  top: { id: number; title: string; section: string; sectionLabel: string }[];
};

export type BriefingListResponse = { page: number; total: number; pageSize: number; items: IssueListItem[] };

/** art=1 — 그림 이야기 아침판에서 그림이 없는 장을 그림 없이 받아요 (사이트와 같게) */
export const briefingPath = (p: { date?: string; edition?: Edition } = {}) => {
  const sp = new URLSearchParams({ edition: p.edition ?? 'morning', art: '1' });
  if (p.date) sp.set('date', p.date);
  return `/briefing?${sp}`;
};
