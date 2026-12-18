import "server-only";

/**
 * 새 기관 제안(add_company)이 들어올 때 그 기관 로고를 미리 찾아 둬요.
 * 찾는 방법은 scripts/fetch-logos.mjs 와 같은 코드(scripts/lib/logo-core.mjs) — 공식 누리집 아이콘·헤더 로고,
 * 또는 루틴이 알려 준 공식 CI 이미지(logoUrl·wideLogoUrl).
 * 결과(128px 아바타 PNG·가로형 PNG)는 base64 로 제안에 담겨 운영자 화면에서 미리 보이고, 승인하면 기관과 함께 커밋돼요.
 */

export interface FetchedLogo {
  /** 128×128 PNG (base64) */
  avatar?: string;
  /** 가로형 로고, 최대 480×120 PNG (base64) */
  wide?: string;
  source?: string;
  wideSource?: string;
}

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const MAX_BYTES = 3 * 1024 * 1024;
const REQUEST_MS = 6_000;
const TOTAL_MS = 25_000;

/**
 * 주소는 루틴(에이전트)이 보낸 값이라 서버 안쪽을 찌르지 못하게 걸러요:
 * http(s) 만, IP 주소·localhost·내부 이름은 안 받아요.
 */
function safeUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.username || u.password) return null;
    const host = u.hostname.toLowerCase();
    if (!host.includes(".") || host === "localhost" || /\.(local|internal|localhost)$/.test(host)) return null;
    if (/^[\d.]+$/.test(host) || host.includes(":") || host.startsWith("[")) return null;
    return u;
  } catch {
    return null;
  }
}

/** 한 번 시간 초과·연결 실패한 호스트 — 같은 기관 찾기 안에서는 다시 기다리지 않아요 (해외·클라우드 접속을 막는 누리집이 있어요) */
type Getter = (url: string) => Promise<{ buf: Buffer; url: string } | null>;
function makeGet(): Getter {
  const dead = new Set<string>();
  return async (url) => {
    const host = safeUrl(url)?.hostname;
    if (!host || dead.has(host)) return null;
    const r = await get(url);
    if (r === undefined) dead.add(host);
    return r ?? null;
  };
}

/** undefined = 연결 실패·시간 초과(호스트가 막힘), null = 응답은 왔지만 못 씀 */
async function get(url: string): Promise<{ buf: Buffer; url: string } | null | undefined> {
  const u = safeUrl(url);
  if (!u) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQUEST_MS);
  try {
    const res = await fetch(u, {
      headers: { "user-agent": UA, "accept-language": "ko-KR,ko;q=0.9" },
      redirect: "follow",
      signal: ctrl.signal,
      cache: "no-store",
    });
    // 넘겨받은 끝 주소도 다시 확인 (내부 주소로 넘기는 경우)
    if (!res.ok || !safeUrl(res.url || u.href)) {
      console.warn(`[logo] ${res.status} ${u.href}`);
      return null;
    }
    const len = Number(res.headers.get("content-length") ?? 0);
    if (len > MAX_BYTES) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0 || buf.length > MAX_BYTES) return null;
    return { buf, url: res.url || u.href };
  } catch (e) {
    // 어디서 막히는지 운영 로그로 볼 수 있게 (시간 초과·인증서·연결 거부)
    const err = e as { name?: string; cause?: { code?: string } };
    console.warn(`[logo] ${err.name === "AbortError" ? "timeout" : (err.cause?.code ?? err.name ?? "error")} ${u.href}`);
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

/** 로고를 못 찾거나 25초가 넘으면 null — 그래도 제안은 그대로 올라가고, 운영자 화면에 '로고 없음'으로 보여요 */
export async function fetchCompanyLogo(homepage: string | undefined, logoUrl?: string | null, wideLogoUrl?: string | null): Promise<FetchedLogo | null> {
  const home = homepage ? safeUrl(homepage) : null;
  if (!home && !logoUrl) return null;
  const override = logoUrl || wideLogoUrl ? { ...(logoUrl ? { url: logoUrl } : {}), ...(wideLogoUrl ? { wide: wideLogoUrl } : {}) } : null;
  // 헤더 가로 로고는 산하 서비스 로고일 때가 많아 쓰지 않아요 — 가로형은 루틴이 준 공식 CI 이미지(wideLogoUrl)로만
  // 그림 처리(sharp)는 여기서만 불러요 — 혹시 못 불러와도 제안 저장(일정 제안 포함)은 그대로 돼요
  const work = import("../../../scripts/lib/logo-core.mjs")
    .then(({ findLogo }) => findLogo({ homepage: home?.href ?? String(logoUrl), override, get: makeGet(), headerWide: false }))
    .then((r) => ({
      ...(r.avatar ? { avatar: r.avatar.toString("base64"), source: r.source ?? undefined } : {}),
      ...(r.wide ? { wide: r.wide.toString("base64"), wideSource: r.wideSource ?? undefined } : {}),
    }));
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), TOTAL_MS));
  work.catch(() => null); // 시간이 넘어 버려진 작업의 실패는 무시
  try {
    const out = await Promise.race([work, timeout]);
    return out && (out.avatar || out.wide) ? out : null;
  } catch {
    return null;
  }
}
