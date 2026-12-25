import "server-only";
import type { ProposalLogo } from "../proposals-meta";
import type { Company, Recruitment } from "../types";

/**
 * 승인한 일정 수정·새 기관을 GitHub 저장소에 바로 커밋 (→ Vercel 이 자동으로 다시 배포)
 * 필요한 환경 변수: GITHUB_TOKEN (이 저장소만 Contents 읽기·쓰기 권한의 fine-grained 토큰)
 * 선택: GITHUB_REPO (owner/repo — 없으면 Vercel 이 알려 주는 저장소), GITHUB_BRANCH (기본 main)
 *
 * 새 기관은 여러 파일을 커밋 하나로 묶어요 (Git Data API: blob → tree → commit → ref). 그래서 기관 정보·일정·로고가
 * 한 번에 들어가고 배포도 한 번이에요. 일정 수정은 파일 하나라 예전처럼 Contents API 로 커밋해요.
 */

const FILE = "src/data/generated/recruitment-updates.json";
const COMPANIES_FILE = "src/data/generated/companies.json";
const LOGOS_FILE = "src/data/logos.json";
const WIDE_LOGOS_FILE = "src/data/logos-wide.json";
const LOGO_SOURCES_FILE = "scripts/logo-sources.json";

export function githubConfig(): { token: string; repo: string; branch: string } | null {
  const token = process.env.GITHUB_TOKEN?.trim();
  const repo =
    process.env.GITHUB_REPO?.trim() ||
    (process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG
      ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`
      : "");
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return null;
  return { token, repo, branch: process.env.GITHUB_BRANCH?.trim() || "main" };
}

async function gh(path: string, init: RequestInit & { token: string; accept?: string }) {
  const { token, accept, ...rest } = init;
  return fetch(`https://api.github.com${path}`, {
    ...rest,
    headers: {
      authorization: `Bearer ${token}`,
      accept: accept ?? "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "content-type": "application/json",
    },
    cache: "no-store",
  });
}

/** 바꿀 파일 하나 — JSON 이면 지금 내용을 받아 고치는 함수, 그림이면 바이트 */
type Change = { path: string; json: (current: unknown) => unknown } | { path: string; bytes: Buffer };

async function commitFiles(changes: Change[], message: string): Promise<{ commitUrl: string | null }> {
  const cfg = githubConfig();
  if (!cfg) throw new Error("GITHUB_TOKEN 이 설정되지 않았어요");
  const repo = `/repos/${cfg.repo}`;
  const call = async <T>(path: string, init: { method?: string; body?: unknown; accept?: string } = {}): Promise<{ ok: boolean; status: number; data: T }> => {
    const res = await gh(`${repo}${path}`, {
      token: cfg.token,
      method: init.method ?? "GET",
      ...(init.accept ? { accept: init.accept } : {}),
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    });
    const data = (init.accept?.includes("raw") ? await res.text() : await res.json().catch(() => null)) as T;
    return { ok: res.ok, status: res.status, data };
  };

  for (let attempt = 0; attempt < 2; attempt++) {
    const ref = await call<{ object: { sha: string } }>(`/git/ref/heads/${encodeURIComponent(cfg.branch)}`);
    if (!ref.ok) throw new Error(`GitHub 브랜치를 읽지 못했어요 (${ref.status})`);
    const head = ref.data.object.sha;
    const commit = await call<{ tree: { sha: string } }>(`/git/commits/${head}`);
    if (!commit.ok) throw new Error(`GitHub 커밋을 읽지 못했어요 (${commit.status})`);

    const tree: { path: string; mode: "100644"; type: "blob"; sha: string }[] = [];
    for (const ch of changes) {
      let content: string;
      if ("json" in ch) {
        // raw 로 받아 크기 제한(1MB) 없이 읽어요. 아직 없는 파일이면 빈 값에서 시작
        const cur = await call<string>(`/contents/${ch.path}?ref=${head}`, { accept: "application/vnd.github.raw+json" });
        if (!cur.ok && cur.status !== 404) throw new Error(`GitHub 파일을 읽지 못했어요: ${ch.path} (${cur.status})`);
        const next = ch.json(cur.ok ? JSON.parse(cur.data) : undefined);
        content = Buffer.from(`${JSON.stringify(next, null, 2)}\n`, "utf8").toString("base64");
      } else {
        content = ch.bytes.toString("base64");
      }
      const blob = await call<{ sha: string }>("/git/blobs", { method: "POST", body: { content, encoding: "base64" } });
      if (!blob.ok) throw new Error(`GitHub 파일을 올리지 못했어요: ${ch.path} (${blob.status})`);
      tree.push({ path: ch.path, mode: "100644", type: "blob", sha: blob.data.sha });
    }

    const newTree = await call<{ sha: string }>("/git/trees", { method: "POST", body: { base_tree: commit.data.tree.sha, tree } });
    if (!newTree.ok) throw new Error(`GitHub 트리를 만들지 못했어요 (${newTree.status})`);
    const newCommit = await call<{ sha: string; html_url?: string }>("/git/commits", {
      method: "POST",
      body: { message, tree: newTree.data.sha, parents: [head] },
    });
    if (!newCommit.ok) throw new Error(`GitHub 커밋을 만들지 못했어요 (${newCommit.status})`);
    const moved = await call(`/git/refs/heads/${encodeURIComponent(cfg.branch)}`, { method: "PATCH", body: { sha: newCommit.data.sha, force: false } });
    if (moved.ok) return { commitUrl: newCommit.data.html_url ?? null };
    // 그사이 다른 커밋이 들어왔으면(앞으로 감기 안 됨) 처음부터 한 번 더
    if (moved.status !== 409 && moved.status !== 422) throw new Error(`GitHub 커밋 실패 (${moved.status})`);
  }
  throw new Error("GitHub 커밋이 충돌했어요. 잠시 뒤 다시 시도해 주세요.");
}

const upsertRecords = (records: Recruitment[]) => (current: unknown) => {
  const list = (Array.isArray(current) ? current : []) as Recruitment[];
  const map = new Map(list.map((r) => [r.companyId, r]));
  for (const r of records) map.set(r.companyId, r);
  return [...map.values()].sort((a, b) => (a.companyId < b.companyId ? -1 : 1));
};

const setKey = (key: string, value: string) => (current: unknown) => {
  const obj = { ...((current && typeof current === "object" ? current : {}) as Record<string, string>), [key]: value };
  return Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
};

/**
 * 기관별 레코드를 넣거나 바꿔서 커밋 — 파일 하나라 Contents API 로 (예전부터 쓰던 길 그대로).
 * 충돌(동시에 다른 커밋)이 나면 한 번 다시 시도
 */
export async function upsertRecruitmentRecords(records: Recruitment[], message: string): Promise<{ commitUrl: string | null }> {
  const cfg = githubConfig();
  if (!cfg) throw new Error("GITHUB_TOKEN 이 설정되지 않았어요");
  const path = `/repos/${cfg.repo}/contents/${FILE}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    const cur = await gh(`${path}?ref=${encodeURIComponent(cfg.branch)}`, { token: cfg.token });
    if (!cur.ok) throw new Error(`GitHub 파일을 읽지 못했어요 (${cur.status})`);
    const meta = (await cur.json()) as { sha: string; content: string; encoding: string };
    const next = upsertRecords(records)(JSON.parse(Buffer.from(meta.content, "base64").toString("utf8")));
    const body = `${JSON.stringify(next, null, 2)}\n`;

    const put = await gh(path, {
      token: cfg.token,
      method: "PUT",
      body: JSON.stringify({
        message,
        content: Buffer.from(body, "utf8").toString("base64"),
        sha: meta.sha,
        branch: cfg.branch,
      }),
    });
    if (put.ok) {
      const res = (await put.json()) as { commit?: { html_url?: string } };
      return { commitUrl: res.commit?.html_url ?? null };
    }
    if (put.status !== 409 && put.status !== 422) throw new Error(`GitHub 커밋 실패 (${put.status})`);
  }
  throw new Error("GitHub 커밋이 충돌했어요. 잠시 뒤 다시 시도해 주세요.");
}

/**
 * 새 기관 추가: 기관 목록(companies.json) + 첫 채용 일정(recruitment-updates.json) + 로고(있으면 public/logos·logos.json)를 커밋 하나로.
 * 같은 id 가 이미 있으면 바꿔 끼우니 다시 시도해도 두 번 들어가지 않아요.
 */
export async function addCompanyWithRecord(
  company: Company,
  record: Recruitment,
  logo: ProposalLogo | null | undefined,
  message: string,
  /** 공식 CI 이미지 주소 — 서버가 로고를 못 받았으면 logo-sources.json 에 남겨, PC 에서 fetch-logos.mjs --only {id} 로 채워요 */
  logoSource?: { url?: string; wide?: string },
): Promise<{ commitUrl: string | null }> {
  const changes: Change[] = [
    {
      path: COMPANIES_FILE,
      json: (current) => [...((Array.isArray(current) ? current : []) as Company[]).filter((c) => c.id !== company.id), company],
    },
    { path: FILE, json: upsertRecords([record]) },
  ];
  if (logo?.avatar) {
    changes.push({ path: `public/logos/${company.id}.png`, bytes: Buffer.from(logo.avatar, "base64") });
    changes.push({ path: LOGOS_FILE, json: setKey(company.id, `/logos/${company.id}.png`) });
  }
  if (logo?.wide) {
    changes.push({ path: `public/logos/wide/${company.id}.png`, bytes: Buffer.from(logo.wide, "base64") });
    changes.push({ path: WIDE_LOGOS_FILE, json: setKey(company.id, `/logos/wide/${company.id}.png`) });
  }
  if ((!logo?.avatar || !logo?.wide) && (logoSource?.url || logoSource?.wide)) {
    const entry = { ...(logoSource.url ? { url: logoSource.url } : {}), ...(logoSource.wide ? { wide: logoSource.wide } : {}) };
    changes.push({
      path: LOGO_SOURCES_FILE,
      json: (current) => ({ ...((current && typeof current === "object" ? current : {}) as Record<string, unknown>), [company.id]: entry }),
    });
  }
  return commitFiles(changes, message);
}

/**
 * 잡알리오에서 자동으로 찾은 공고들을 커밋 하나로 (src/lib/server/alio-scan.ts).
 * 로고는 공공기관 명부를 만들 때 public/logos 에 미리 넣어 뒀으니 여기서는 기관 정보와 일정만 넣어요.
 * 그사이 다른 커밋으로 그 기관에 앞으로의 일정이 들어왔으면 덮어쓰지 않아요.
 */
export async function addAutoPostings(companies: Company[], records: Recruitment[], message: string, today: string): Promise<{ commitUrl: string | null }> {
  const changes: Change[] = [
    {
      path: FILE,
      json: (current) => {
        const busy = new Set(
          ((Array.isArray(current) ? current : []) as Recruitment[]).filter((r) => r.status === "confirmed" && r.events.some((e) => (e.endDate ?? e.date) >= today)).map((r) => r.companyId),
        );
        return upsertRecords(records.filter((r) => !busy.has(r.companyId)))(current);
      },
    },
  ];
  if (companies.length) {
    changes.push({
      path: COMPANIES_FILE,
      json: (current) => {
        const list = (Array.isArray(current) ? current : []) as Company[];
        const have = new Set(list.map((c) => c.id));
        return [...list, ...companies.filter((c) => !have.has(c.id))];
      },
    });
  }
  return commitFiles(changes, message);
}
