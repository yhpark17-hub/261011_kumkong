import "server-only";
import { RECRUITMENTS, getCompany } from "../data";
import { addDays, diffDays, formatShort, todayKST } from "../date";
import { CATEGORY_INFO } from "../magazine-meta";
import { CATEGORY_ORDER, EVENT_META } from "../meta";
import { eventLabel } from "../schedule";
import type { Category, EventType, ScheduleEvent } from "../types";
import { issuesOn } from "./briefing";
import { db } from "./db";
import { listArticles } from "./magazine";
import { listExams } from "./reviews";

/**
 * 금콩 앱 알림 (Vercel 크론, vercel.json) — 기기마다 고른 것만, 고른 기관만 보내요.
 * - d1·d0: 전형 일정 전날 오전 9시·당일 오전 8시
 * - new: 새 공고 · 그날 브리핑 · 매거진 새 글 (오전 7시부터 두 시간마다 — 새로 올라온 것만)
 * - reviews: 필기 당일 오후 3시 — "오늘 필기 보셨나요? 후기를 남겨 주세요"
 * 계정 없이 기기 푸시 토큰 + 관심 기관 목록 + 알림 설정만 받아요. 보내기는 Expo 푸시 서비스(iOS APNs·Android FCM을 대신 보내 줌).
 */

export type AlertKind = "d1" | "d0";
export type CronKind = AlertKind | "new" | "reviews";
export const isCronKind = (v: unknown): v is CronKind => v === "d1" || v === "d0" || v === "new" || v === "reviews";

/** 알림을 보낼 수 있는 일정 (접수 시작은 '마감'이 아니라서 빼요) */
export const ALERT_TYPES: EventType[] = ["doc", "written", "interview1", "interview2", "final"];

/** 어느 기관 소식을 받나 — 전체, 또는 관심 기관·기관 종류를 함께 골라서 (하나라도 맞으면 받아요) */
export interface AlertWho {
  all: boolean;
  fav: boolean;
  cats: Category[];
}

export interface AlertPrefs {
  posting: { on: boolean; who: AlertWho };
  schedule: { on: boolean; who: AlertWho; d1: boolean; d0: boolean; types: EventType[] };
  reviews: { on: boolean; who: AlertWho };
  magazine: { morning: boolean; noon: boolean; articles: boolean };
}

type Loose = Record<string, unknown>;
const obj = (v: unknown): Loose => (v && typeof v === "object" ? (v as Loose) : {});

function parseWho(raw: unknown): AlertWho {
  const w = obj(raw);
  return { all: w.all === true, fav: w.fav !== false, cats: Array.isArray(w.cats) ? CATEGORY_ORDER.filter((c) => (w.cats as unknown[]).includes(c)) : [] };
}

/** 기기가 보낸 설정 다듬기. 종류별 설정이 없던 첫 시험판({ d1, d0, types })은 '관심 기관 일정'만 켠 것으로 봐요 */
export function parsePrefs(raw: unknown): AlertPrefs {
  const o = obj(typeof raw === "string" ? safeJson(raw) : raw);
  const legacy = o.schedule === undefined;
  const sc = legacy ? o : obj(o.schedule);
  const topic = (v: unknown) => ({ on: obj(v).on === true, who: parseWho(obj(v).who) });
  const mag = obj(o.magazine);
  return {
    posting: topic(o.posting),
    schedule: {
      on: legacy || sc.on === true,
      who: parseWho(sc.who),
      d1: sc.d1 !== false,
      d0: sc.d0 !== false,
      types: Array.isArray(sc.types) ? ALERT_TYPES.filter((t) => (sc.types as unknown[]).includes(t)) : ALERT_TYPES,
    },
    reviews: topic(o.reviews),
    magazine: { morning: mag.morning === true, noon: mag.noon === true, articles: mag.articles === true },
  };
}

/** 이 기관 소식을 받을 기기인지 */
export function wants(who: AlertWho, favorites: ReadonlySet<string>, companyId: string): boolean {
  if (who.all || (who.fav && favorites.has(companyId))) return true;
  const category = getCompany(companyId)?.category;
  return category !== undefined && who.cats.includes(category);
}

function safeJson(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

export const isPushToken = (v: unknown): v is string => typeof v === "string" && /^Expo(nent)?PushToken\[[A-Za-z0-9_-]{8,200}\]$/.test(v);

/** 관심 기관 — 아는 기관만, 최대 300곳 */
export function cleanFavorites(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === "string" && Boolean(getCompany(x))))].slice(0, 300);
}

export async function saveDevice(d: { token: string; platform: "ios" | "android"; favorites: string[]; prefs: AlertPrefs }) {
  const client = await db();
  const now = Date.now();
  await client.execute({
    sql: `INSERT INTO app_devices (token, platform, favorites, prefs, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(token) DO UPDATE SET platform = excluded.platform, favorites = excluded.favorites, prefs = excluded.prefs, updated_at = excluded.updated_at`,
    args: [d.token, d.platform, JSON.stringify(d.favorites), JSON.stringify(d.prefs), now, now],
  });
}

export async function removeDevice(token: string) {
  const client = await db();
  await client.execute({ sql: "DELETE FROM app_devices WHERE token = ?", args: [token] });
  await client.execute({ sql: "DELETE FROM app_push_log WHERE token = ?", args: [token] });
}

interface Device {
  token: string;
  favorites: ReadonlySet<string>;
  prefs: AlertPrefs;
  createdAt: number;
}

async function loadDevices(): Promise<Device[]> {
  const client = await db();
  const res = await client.execute("SELECT token, favorites, prefs, created_at FROM app_devices");
  return res.rows.map((r) => ({
    token: String(r.token),
    favorites: new Set(cleanFavorites(safeJson(String(r.favorites)))),
    prefs: parsePrefs(r.prefs),
    createdAt: Number(r.created_at),
  }));
}

export async function deviceExists(token: string): Promise<boolean> {
  const client = await db();
  const res = await client.execute({ sql: "SELECT 1 FROM app_devices WHERE token = ?", args: [token] });
  return res.rows.length > 0;
}

/* ------------------------------------------------------------------ */
/* 어떤 일정을 알리나                                                    */
/* ------------------------------------------------------------------ */

export interface DueEvent {
  /** 기관·일정·날짜로 만든 열쇠 (보낸 기록) */
  key: string;
  companyId: string;
  name: string;
  shortName: string;
  type: EventType;
  label: string;
  time?: string;
  recruitmentTitle: string;
}

/** 알림 기준일 — 서류 마감은 마감일(기간이면 끝날), 나머지는 시작일 */
const alertDate = (e: ScheduleEvent) => (e.type === "doc" ? (e.endDate ?? e.date) : e.date);

/**
 * 그날(target)이 기준일인 일정 — 공고로 확인된 일정만 (전년도 기준 '예상' 일정은 날짜가 틀릴 수 있어 알리지 않아요)
 */
export function dueEvents(target: string): DueEvent[] {
  const out: DueEvent[] = [];
  for (const r of RECRUITMENTS) {
    if (r.status !== "confirmed") continue;
    const c = getCompany(r.companyId);
    if (!c) continue;
    for (const e of r.events) {
      if (!ALERT_TYPES.includes(e.type) || alertDate(e) !== target) continue;
      out.push({
        key: `${target}:${r.companyId}:${e.type}:${e.label ?? ""}`,
        companyId: r.companyId,
        name: c.name,
        shortName: c.shortName,
        type: e.type,
        label: eventLabel(e),
        time: e.time,
        recruitmentTitle: r.title,
      });
    }
  }
  return out;
}

/** 지금 접수 중인 공고 하나 */
export interface OpenPosting {
  key: string;
  companyId: string;
  name: string;
  shortName: string;
  title: string;
  docDate: string | null;
  docTime?: string;
}

/**
 * 새 공고 알림 후보 — 공고로 확인됐고 아직 서류를 낼 수 있는 신입 채용.
 * (마감일을 모르면 공고가 뜬 지 일주일까지. 체험형 인턴은 앱 화면에 아직 없어서 빼요)
 */
export function openPostings(today: string): OpenPosting[] {
  const out: OpenPosting[] = [];
  for (const r of RECRUITMENTS) {
    if (r.status !== "confirmed") continue;
    const c = getCompany(r.companyId);
    if (!c) continue;
    const posted = r.events.filter((e) => e.type === "posting" && e.date <= today).map((e) => e.date).sort().at(-1);
    const doc = r.events.filter((e) => e.type === "doc" && (!posted || alertDate(e) >= posted)).sort((a, b) => (alertDate(a) < alertDate(b) ? -1 : 1))[0];
    const docDate = doc ? alertDate(doc) : null;
    // 공고 시작일이 아직 안 온 일정은 그날이 되면 알려요
    if (!posted && (!docDate || r.events.some((e) => e.type === "posting"))) continue;
    if (docDate ? docDate < today : diffDays(posted!, today) > 7) continue;
    out.push({
      key: `posting:${r.companyId}:${posted ?? `doc${docDate}`}`,
      companyId: r.companyId,
      name: c.name,
      shortName: c.shortName,
      title: r.title,
      docDate,
      docTime: doc?.time,
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* 알림 글                                                              */
/* ------------------------------------------------------------------ */

export interface PushMessage {
  to: string;
  title: string;
  body: string;
  data: { path: string };
  sound: "default";
  channelId: "alerts";
  priority: "high";
}

/** path = 누르면 여는 화면. 앱 화면(/company/…, /calendar, /)이거나 사이트 경로(/magazine/…, /reviews/…) */
export function message(to: string, title: string, body: string, path: string): PushMessage {
  return { to, title, body: body.length > 160 ? `${body.slice(0, 157)}…` : body, data: { path }, sound: "default", channelId: "alerts", priority: "high" };
}

/**
 * 여러 건을 한 알림에 — 한 줄에 하나씩, 앞에서 SHOW_LINES 건만, 나머지는 "외 N건".
 * (아이폰 잠금 화면은 본문을 네 줄쯤 보여 줘요. 줄을 ' · '로 잇기만 하면 말줄임으로 잘려 지저분해요)
 */
const SHOW_LINES = 3;
function lines(items: string[]): string {
  if (items.length <= SHOW_LINES + 1) return items.join("\n");
  return [...items.slice(0, SHOW_LINES), `외 ${items.length - SHOW_LINES}건`].join("\n");
}

/** 이름만 늘어놓을 때 — 넷까지는 다, 더 많으면 앞의 셋 + "외 N곳" */
function names(items: string[]): string {
  return items.length <= SHOW_LINES + 1 ? items.join(" · ") : `${items.slice(0, SHOW_LINES).join(" · ")} 외 ${items.length - SHOW_LINES}곳`;
}

const WHEN: Record<AlertKind, string> = { d1: "내일", d0: "오늘" };
/** 서류 마감은 이름에 '마감'이 있으니 시각만 "17:00까지" */
const timeText = (e: DueEvent) => (e.time ? (e.type === "doc" ? `${e.time}까지` : e.time) : "");

export function composeSchedule(token: string, kind: AlertKind, events: DueEvent[]): PushMessage {
  if (events.length === 1) {
    const [e] = events;
    return message(token, `${WHEN[kind]} ${e.name} ${e.label}`, [timeText(e), e.recruitmentTitle].filter(Boolean).join(" · "), `/company/${e.companyId}`);
  }
  // 여러 건이면 한 번에 — 마감 먼저
  const sorted = [...events].sort((a, b) => EVENT_META[a.type].order - EVENT_META[b.type].order);
  const body = lines(sorted.map((e) => [`${e.shortName} ${e.label}`, timeText(e)].filter(Boolean).join(" · ")));
  return message(token, `${WHEN[kind]} 채용 일정 ${events.length}건`, body, "/calendar");
}

export function composePostings(token: string, posts: OpenPosting[]): PushMessage {
  const until = (p: OpenPosting) => (p.docDate ? `${formatShort(p.docDate)}${p.docTime ? ` ${p.docTime}` : ""}` : "");
  if (posts.length === 1) {
    const [p] = posts;
    return message(token, `새 공고 · ${p.name}`, [p.title, until(p) && `서류 마감 ${until(p)}`].filter(Boolean).join(" · "), `/company/${p.companyId}`);
  }
  // 마감이 가까운 공고부터, 줄마다 "기관 · 12.28 (월) 마감" (시각은 한 건일 때만)
  const sorted = [...posts].sort((a, b) => (a.docDate ?? "9999").localeCompare(b.docDate ?? "9999"));
  const body = lines(sorted.map((p) => (p.docDate ? `${p.shortName} · ${formatShort(p.docDate)} 마감` : p.shortName)));
  return message(token, `새 공고 ${posts.length}건`, body, "/");
}

/** 오늘 치른 필기 하나 — 후기를 남겨 달라고 알려요 */
export interface ExamToday {
  key: string;
  examId: string;
  companyId: string;
  name: string;
  shortName: string;
  label: string;
}

export function composeReviewAsk(token: string, exams: ExamToday[]): PushMessage {
  if (exams.length === 1) {
    const [e] = exams;
    return message(token, `오늘 ${e.name} 필기 보셨나요?`, `${e.label} 후기를 남겨 주세요. 난이도와 출제 유형을 모아 함께 보여 드려요`, `/reviews/${e.examId}`);
  }
  return message(token, `오늘 필기 ${exams.length}곳 — 보셨다면 후기를 남겨 주세요`, names(exams.map((e) => e.shortName)), "/reviews");
}

/* ------------------------------------------------------------------ */
/* 보내기                                                               */
/* ------------------------------------------------------------------ */

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

type Ticket = { status: "ok"; id: string } | { status: "error"; message: string; details?: { error?: string } };

/** Expo 푸시로 보내기 (한 번에 100건까지) — 받은 표(ticket)를 같은 순서로 돌려줘요 */
export async function pushToExpo(messages: PushMessage[]): Promise<Ticket[]> {
  const tickets: Ticket[] = [];
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const res = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
      },
      body: JSON.stringify(chunk),
    });
    const json = (await res.json().catch(() => null)) as { data?: Ticket[] } | null;
    const data = json?.data ?? [];
    for (let k = 0; k < chunk.length; k++) tickets.push(data[k] ?? { status: "error", message: `HTTP ${res.status}` });
  }
  return tickets;
}

export interface AlertRun {
  kind: CronKind;
  /** 알릴 거리 (일정·공고·판·글·시험) 수 */
  due: number;
  /** 받을 기기 수 (알림 종류마다 따로 셈) */
  devices: number;
  sent: number;
  skipped: number;
  removed: number;
  errors: string[];
}

/** 한 기기에 보낼 한 묶음 — 같은 기기·같은 열쇠는 한 번만 */
interface Plan<T extends { key: string }> {
  token: string;
  items: T[];
}

/**
 * 보낼 것은 먼저 기록하고(크론이 겹쳐 돌아도 한 번만), 새로 기록된 것만 묶어 보내요.
 * prefix = 기록 열쇠 앞머리 (전날·당일처럼 같은 일정을 두 번 알리는 경우 구분)
 */
async function deliver<T extends { key: string }>(run: AlertRun, plans: Plan<T>[], compose: (token: string, items: T[]) => PushMessage, prefix = "") {
  run.devices += plans.length;
  if (!plans.length) return;
  const client = await db();
  const now = Date.now();
  const rows = plans.flatMap((p) => p.items.map((item) => ({ token: p.token, item })));
  const fresh = new Map<string, T[]>();
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const res = await client.batch(
      chunk.map((r) => ({ sql: "INSERT OR IGNORE INTO app_push_log (token, event_key, sent_at) VALUES (?, ?, ?)", args: [r.token, `${prefix}${r.item.key}`, now] })),
      "write",
    );
    for (const [k, r] of chunk.entries()) {
      if (res[k].rowsAffected > 0) fresh.set(r.token, [...(fresh.get(r.token) ?? []), r.item]);
      else run.skipped++;
    }
  }

  const messages = [...fresh].map(([token, items]) => compose(token, items));
  const tickets = await pushToExpo(messages);
  for (const [i, t] of tickets.entries()) {
    if (t.status === "ok") run.sent++;
    else if (t.details?.error === "DeviceNotRegistered") {
      await removeDevice(messages[i].to);
      run.removed++;
    } else run.errors.push(t.message);
  }
}

const newRun = (kind: CronKind): AlertRun => ({ kind, due: 0, devices: 0, sent: 0, skipped: 0, removed: 0, errors: [] });

/** 전형 일정 — today(KST) 기준 내일(d1)·오늘(d0) 일정 */
async function runSchedule(kind: AlertKind, today: string, dry: boolean): Promise<AlertRun> {
  const run = newRun(kind);
  const due = dueEvents(kind === "d1" ? addDays(today, 1) : today);
  run.due = due.length;
  if (!due.length) return run;

  const plans: Plan<DueEvent>[] = [];
  for (const d of await loadDevices()) {
    const p = d.prefs.schedule;
    if (!p.on || !p[kind]) continue;
    const items = due.filter((e) => p.types.includes(e.type) && wants(p.who, d.favorites, e.companyId));
    if (items.length) plans.push({ token: d.token, items });
  }
  if (dry) run.devices = plans.length;
  else await deliver(run, plans, (token, items) => composeSchedule(token, kind, items), `${kind}:`);
  return run;
}

/** 새 공고·글을 이만큼까지 '새것'으로 봐요 — 밤사이(21시~7시) 올라온 것도 아침에 알리게 */
const FRESH_MS = 20 * 3600_000;

/**
 * 새 공고 — 사이트 일정 데이터는 배포로 바뀌니, 처음 본 공고를 app_announced 에 적어 두고 새것만 알려요.
 * 기록이 하나도 없으면(첫 실행) 지금 있는 공고는 적기만 하고 알리지 않아요.
 */
async function freshPostings(today: string, dry: boolean): Promise<(OpenPosting & { at: number })[]> {
  const open = openPostings(today);
  if (!open.length) return [];
  const client = await db();
  const now = Date.now();
  if (!dry) {
    const first = !(await client.execute("SELECT 1 FROM app_announced LIMIT 1")).rows.length;
    await client.batch(
      open.map((p) => ({ sql: "INSERT OR IGNORE INTO app_announced (key, first_seen) VALUES (?, ?)", args: [p.key, first ? 0 : now] })),
      "write",
    );
  }
  const seen = new Map((await client.execute("SELECT key, first_seen FROM app_announced")).rows.map((r) => [String(r.key), Number(r.first_seen)]));
  return open.map((p) => ({ ...p, at: seen.get(p.key) ?? now })).filter((p) => p.at > now - FRESH_MS);
}

/** 새로 올라온 것 — 새 공고 · 오늘 브리핑 · 매거진 글. 알림을 켜기 전에 올라온 것은 보내지 않아요 */
async function runNew(today: string, dry: boolean): Promise<AlertRun> {
  const run = newRun("new");
  const now = Date.now();
  const [postings, issues, articles] = await Promise.all([freshPostings(today, dry), issuesOn(today), listArticles({ pageSize: 5 })]);
  const posts = articles.items.filter((a) => a.publishedAt != null && a.publishedAt > now - FRESH_MS);
  run.due = postings.length + issues.length + posts.length;
  if (!run.due) return run;
  const devices = await loadDevices();

  const postingPlans: Plan<OpenPosting>[] = [];
  for (const d of devices) {
    const p = d.prefs.posting;
    const items = p.on ? postings.filter((x) => d.createdAt <= x.at && wants(p.who, d.favorites, x.companyId)) : [];
    if (items.length) postingPlans.push({ token: d.token, items });
  }

  /** 모두에게 같은 글 하나 (브리핑 한 판·매거진 글) */
  const feeds = [
    ...issues.map((i) => ({
      key: `issue:${i.date}:${i.edition}`,
      at: i.publishedAt ?? now,
      on: (p: AlertPrefs) => p.magazine[i.edition],
      title: i.edition === "morning" ? "오늘의 금콩 브리핑" : "오늘의 점심 3문제",
      body: i.title,
      path: `/magazine/letter/${i.date}/${i.edition}`,
    })),
    ...posts.map((a) => ({
      key: `article:${a.id}`,
      at: a.publishedAt ?? now,
      on: (p: AlertPrefs) => p.magazine.articles,
      title: `새 글 · ${CATEGORY_INFO[a.category].label}`,
      body: a.title,
      path: `/magazine/${a.id}`,
    })),
  ].map((f) => ({ feed: f, plans: devices.filter((d) => f.on(d.prefs) && d.createdAt <= f.at).map((d) => ({ token: d.token, items: [f] })) }));

  if (dry) {
    run.devices = postingPlans.length + feeds.reduce((s, f) => s + f.plans.length, 0);
    return run;
  }
  await deliver(run, postingPlans, composePostings);
  for (const { feed, plans } of feeds) await deliver(run, plans, (token) => message(token, feed.title, feed.body, feed.path));
  return run;
}

/**
 * 필기 후기 — 오늘 필기가 있는 기관을 고른 기기에 오후 3시쯤 "후기를 남겨 주세요".
 * 공고로 확인된 시험만 (예상 일정은 날짜가 틀릴 수 있어요). 같은 기관 같은 날 회차가 둘이어도 한 번만.
 */
async function runReviews(today: string, dry: boolean): Promise<AlertRun> {
  const run = newRun("reviews");
  const seen = new Set<string>();
  const exams = listExams().flatMap((e): ExamToday[] => {
    if (e.date !== today || e.expected || seen.has(e.id)) return [];
    seen.add(e.id);
    return [{ key: `review-ask:${e.id}`, examId: e.id, companyId: e.companyId, name: e.companyName, shortName: e.shortName, label: e.label }];
  });
  run.due = exams.length;
  if (!exams.length) return run;

  const plans: Plan<ExamToday>[] = [];
  for (const d of await loadDevices()) {
    const p = d.prefs.reviews;
    const items = p.on ? exams.filter((e) => wants(p.who, d.favorites, e.companyId)) : [];
    if (items.length) plans.push({ token: d.token, items });
  }
  if (dry) run.devices = plans.length;
  else await deliver(run, plans, composeReviewAsk);
  return run;
}

/** 크론 한 번. dry = 보낼 것만 세고 보내지도 적지도 않음 */
export async function runAlerts(kind: CronKind, opts: { dry?: boolean; today?: string } = {}): Promise<AlertRun> {
  const today = opts.today ?? todayKST();
  const dry = opts.dry ?? false;
  const run = kind === "new" ? await runNew(today, dry) : kind === "reviews" ? await runReviews(today, dry) : await runSchedule(kind, today, dry);
  if (!dry) {
    // 한 달 지난 기록은 정리
    const client = await db();
    await client.execute({ sql: "DELETE FROM app_push_log WHERE sent_at < ?", args: [Date.now() - 31 * 86_400_000] });
  }
  return run;
}
