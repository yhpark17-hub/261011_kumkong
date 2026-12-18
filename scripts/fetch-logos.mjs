/**
 * 기관 로고 수집 스크립트
 *
 *   node scripts/fetch-logos.mjs            # 로고가 없는 기관만
 *   node scripts/fetch-logos.mjs --force    # 전부 다시
 *   node scripts/fetch-logos.mjs --only lh,ex
 *
 * 각 기관 공식 홈페이지의 아이콘(apple-touch-icon, icon, favicon.ico)과
 * Google 파비콘 서비스를 후보로 받아 가장 큰 이미지를 고르고,
 * 128×128 PNG로 다시 인코딩해 public/logos/{id}.png 에 저장합니다.
 * (원본 파일은 저장하지 않으며 SVG는 보안상 사용하지 않습니다.)
 * 결과 매핑은 src/data/logos.json 에 기록합니다.
 * 찾는 방법은 scripts/lib/logo-core.mjs (서버의 새 기관 제안도 같은 코드를 써요).
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { findLogo } from "./lib/logo-core.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT_DIR = join(ROOT, "public", "logos");
const MANIFEST = join(ROOT, "src", "data", "logos.json");
const WIDE_DIR = join(OUT_DIR, "wide");
const WIDE_MANIFEST = join(ROOT, "src", "data", "logos-wide.json");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const TIMEOUT_MS = 12_000;
const MAX_BYTES = 3 * 1024 * 1024;
const CONCURRENCY = 6;

const args = process.argv.slice(2);
const FORCE = args.includes("--force");
const onlyArg = args.find((a) => a.startsWith("--only"));
const ONLY = onlyArg ? new Set((onlyArg.split("=")[1] ?? args[args.indexOf(onlyArg) + 1] ?? "").split(",")) : null;

/* ---------------- 기관 목록 ---------------- */

async function loadCompanies() {
  const list = [];
  const ts = await readFile(join(ROOT, "src", "data", "companies.ts"), "utf8");
  for (const block of ts.split("company({").slice(1)) {
    const id = block.match(/\bid:\s*"([^"]+)"/)?.[1];
    const homepage = block.match(/\bhomepage:\s*"([^"]+)"/)?.[1];
    if (id && homepage) list.push({ id, homepage });
  }
  const genPath = join(ROOT, "src", "data", "generated", "companies.json");
  if (existsSync(genPath)) {
    for (const c of JSON.parse(await readFile(genPath, "utf8"))) {
      if (c.id && c.homepage && !list.some((x) => x.id === c.id)) list.push({ id: c.id, homepage: c.homepage });
    }
  }
  return list;
}

/* ---------------- 네트워크 ---------------- */

async function get(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { "user-agent": UA, "accept-language": "ko-KR,ko;q=0.9" },
      redirect: "follow",
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length === 0 || buf.length > MAX_BYTES) return null;
    return { buf, url: res.url };
  } catch (e) {
    // 중간 인증서가 빠진 국내 사이트: Windows 인증서 체계(Schannel)를 쓰는 curl 로 재시도
    const code = e?.cause?.code ?? "";
    if (process.platform === "win32" && /CERT|LEAF|ISSUER|SELF_SIGNED/.test(code)) return curlGet(url);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function curlGet(url) {
  return new Promise((resolve) => {
    execFile(
      "curl.exe",
      ["-sSL", "--max-time", "12", "--max-filesize", String(MAX_BYTES), "-A", UA, "-w", "\n%{url_effective}", url],
      { encoding: "buffer", maxBuffer: MAX_BYTES + 4096, windowsHide: true },
      (err, stdout) => {
        if (err || !stdout?.length) return resolve(null);
        const nl = stdout.lastIndexOf(0x0a);
        const effective = stdout.subarray(nl + 1).toString("utf8").trim() || url;
        const buf = stdout.subarray(0, nl);
        resolve(buf.length ? { buf, url: effective } : null);
      },
    );
  });
}

/* ---------------- 기관별 처리 ---------------- */

/**
 * scripts/logo-sources.json — 기관 공식 CI 페이지 등에서 찾은 고해상도 로고
 * { "kdb": { "url": "https://...png", "kind": "symbol" | "wordmark" } } 또는 { "kdb": "https://..." }
 */
const OVERRIDES_PATH = join(ROOT, "scripts", "logo-sources.json");
const OVERRIDES = existsSync(OVERRIDES_PATH) ? JSON.parse(await readFile(OVERRIDES_PATH, "utf8")) : {};

async function fetchLogo({ id, homepage }) {
  const r = await findLogo({ homepage, override: OVERRIDES[id] ?? null, get });
  if (r.avatar) await writeFile(join(OUT_DIR, `${id}.png`), r.avatar);
  if (r.wide) {
    await mkdir(WIDE_DIR, { recursive: true });
    await writeFile(join(WIDE_DIR, `${id}.png`), r.wide);
  }
  return { id, ok: Boolean(r.avatar), size: r.size, source: r.source, wide: Boolean(r.wide), wideSource: r.wideSource };
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const manifest = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, "utf8")) : {};
  const wideManifest = existsSync(WIDE_MANIFEST) ? JSON.parse(await readFile(WIDE_MANIFEST, "utf8")) : {};
  const companies = (await loadCompanies()).filter((c) => {
    if (ONLY) return ONLY.has(c.id);
    return FORCE || !manifest[c.id] || (OVERRIDES[c.id] && !wideManifest[c.id] && !manifest[c.id]);
  });
  console.log(`대상 ${companies.length}곳`);

  const report = [];
  let cursor = 0;
  async function worker() {
    while (cursor < companies.length) {
      const c = companies[cursor++];
      const r = await fetchLogo(c);
      report.push(r);
      if (r.ok) manifest[c.id] = `/logos/${c.id}.png`;
      else if (FORCE) delete manifest[c.id];
      if (r.wide) wideManifest[c.id] = `/logos/wide/${c.id}.png`;
      console.log(
        `${r.ok ? `✓ ${c.id} (${r.size}px) ${r.source}` : `✗ ${c.id}`}${r.wide ? ` · 가로형 로고 ${r.wideSource}` : ""}`,
      );
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const sortObj = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(MANIFEST, `${JSON.stringify(sortObj(manifest), null, 2)}\n`);
  await writeFile(WIDE_MANIFEST, `${JSON.stringify(sortObj(wideManifest), null, 2)}\n`);
  const ok = report.filter((r) => r.ok).length;
  console.log(`완료: 아바타 ${ok}/${report.length}, 가로형 ${report.filter((r) => r.wide).length}`);
  const small = report.filter((r) => r.ok && r.size < 64).map((r) => `${r.id}(${r.size})`);
  if (small.length) console.log(`해상도 낮음(64px 미만): ${small.join(", ")}`);
  const missing = report.filter((r) => !r.ok).map((r) => r.id);
  if (missing.length) console.log(`아바타 없음: ${missing.join(",")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
