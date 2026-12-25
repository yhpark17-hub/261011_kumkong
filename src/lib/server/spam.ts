import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { connection } from "next/server";
import { sealOf } from "../form-seal";
import { judgeText, type SpamResult } from "../spam-rules";
import { STATUS, db } from "./db";
import { rateLimit } from "./security";

/**
 * 광고·자동 등록 막기
 * 1) 글쓰기 표(form token): 화면을 실제로 열고, 직접 누르거나 입력한 뒤, 몇 초 이상 지나서 보낸 글만 받아요.
 *    주소로 바로 쏘는 프로그램은 표가 없어서 막히고, 표 하나로는 한 번만 올릴 수 있어요.
 * 2) 글 내용(spam-rules.ts) · 해외 접속 · 짧은 시간에 몰아 쓰기 · 똑같은 글 → 막거나 '확인 대기'로 숨겨 둬요.
 */

const TOKEN_MAX_MS = 3 * 24 * 60 * 60 * 1000;

export const SPAM_MESSAGE = "광고로 보이는 글은 올릴 수 없어요. 잘못 걸러졌다면 '의견 보내기'로 알려 주세요.";
const STALE_MESSAGE = "글쓰기 화면이 오래됐어요. 쓴 내용을 복사해 두고 새로고침한 뒤 다시 올려 주세요.";

function sign(value: string): string {
  const secret = process.env.ADMIN_SECRET || process.env.IP_SALT || "kumkong-dev-salt";
  return createHmac("sha256", secret).update(`form:${value}`).digest("hex").slice(0, 32);
}

/** 글쓰기 표 — 화면을 그릴 때 한 장씩 */
export async function issueFormToken(): Promise<string> {
  await connection();
  const value = `${Date.now().toString(36)}.${randomBytes(9).toString("hex")}`;
  return `${value}.${sign(value)}`;
}

/** 표가 맞는지. 괜찮으면 null, 아니면 안내 문구 */
export function checkFormToken(fd: FormData, minSeconds: number): string | null {
  const token = String(fd.get("ft") ?? "");
  const [at, nonce, sig] = token.split(".");
  if (!at || !nonce || !sig) return STALE_MESSAGE;
  const expected = sign(`${at}.${nonce}`);
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return STALE_MESSAGE;
  if (String(fd.get("fs") ?? "") !== sealOf(token)) return STALE_MESSAGE;
  const age = Date.now() - Number.parseInt(at, 36);
  if (!(age >= 0) || age > TOKEN_MAX_MS) return STALE_MESSAGE;
  if (age < minSeconds * 1000) return "너무 빨리 보냈어요. 잠시 뒤에 다시 눌러 주세요.";
  return null;
}

/** 표를 쓴 것으로 표시 — 이미 쓴 표면 false (등록 직전에 부름) */
export async function spendFormToken(fd: FormData): Promise<boolean> {
  const nonce = String(fd.get("ft") ?? "").split(".")[1] ?? "";
  return rateLimit("form", nonce, TOKEN_MAX_MS / 1000);
}

export const SPENT_MESSAGE = "이미 등록된 글이에요. 새로 쓰려면 화면을 새로고침해 주세요.";

/** 접속 국가 (Vercel 이 붙여 줌, 로컬에서는 없음) — 저장하지 않고 이 자리에서만 봐요 */
async function fromAbroad(): Promise<boolean> {
  const c = (await headers()).get("x-vercel-ip-country");
  return Boolean(c) && c !== "KR";
}

const LIMIT = { posts: { hour: 5, day: 10 }, comments: { hour: 20, day: 60 } } as const;

/** 콩밭 글·댓글: 올려도 되는지. hold 면 숨긴 채 저장 */
export async function judgePost(opts: { table: "posts" | "comments"; texts: string[]; body: string; ipHash: string; editingId?: number }): Promise<SpamResult> {
  const text = judgeText(...opts.texts);
  if (text.action === "block") return log(opts.table, text);

  const reasons = [...text.reasons];
  let hold = text.action === "hold";
  const flag = (why: string) => {
    hold = true;
    reasons.push(why);
  };
  if (await fromAbroad()) flag("해외 접속");

  if (opts.editingId === undefined) {
    const client = await db();
    const now = Date.now();
    const [recent, same] = await Promise.all([
      client.execute({
        sql: `SELECT COUNT(*) AS day, COALESCE(SUM(created_at > ?), 0) AS hour FROM ${opts.table} WHERE ip_hash = ? AND is_admin = 0 AND created_at > ?`,
        args: [now - 3_600_000, opts.ipHash, now - 86_400_000],
      }),
      opts.body.length >= 15
        ? client.execute({
            sql: `SELECT COALESCE(SUM(status = ${STATUS.visible}), 0) AS shown, COUNT(*) AS n FROM ${opts.table} WHERE body = ? AND is_admin = 0 AND created_at > ?`,
            args: [opts.body, now - 14 * 86_400_000],
          })
        : null,
    ]);
    const cap = LIMIT[opts.table];
    if (Number(recent.rows[0]?.hour ?? 0) >= cap.hour || Number(recent.rows[0]?.day ?? 0) >= cap.day) flag("짧은 시간에 여러 글");
    // 지웠다가 다시 올리는 한 번은 봐주고, 공개된 글과 똑같거나 여러 번 되풀이되면 대기
    const s = same?.rows[0];
    if (s && (Number(s.shown) >= 1 || Number(s.n) >= 2)) flag("같은 내용 반복");
  }
  return hold ? log(opts.table, { action: "hold", reasons }) : { action: "ok", reasons: [] };
}

/** 톡·후기처럼 '확인 대기'가 없는 곳: 광고 같으면 받지 않음 */
export function looksLikeAd(...texts: string[]): boolean {
  const r = judgeText(...texts);
  if (r.action !== "ok") log("talk", r);
  return r.action !== "ok";
}

/** 서버 기록에는 이유만 남겨요 (글 내용·IP 는 남기지 않음) */
function log(where: string, r: SpamResult): SpamResult {
  console.warn(`[spam] ${where} ${r.action}: ${r.reasons.join(", ")}`);
  return r;
}
