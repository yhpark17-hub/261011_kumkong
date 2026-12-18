/**
 * 기관 로고 찾기 — 공통 핵심 (scripts/fetch-logos.mjs 와 서버의 새 기관 제안(src/lib/server/logo-fetch.ts)이 함께 씀)
 *
 * 기관 공식 홈페이지의 아이콘(apple-touch-icon, icon, manifest, favicon.ico)과 헤더 로고, Google 파비콘 서비스를 후보로 받아
 * - 아바타: 가장 큰 정사각형 이미지를 128×128 PNG 로
 * - 가로형: 헤더의 가로 로고타입을 최대 480×120 PNG 로 (상세 페이지 상단용)
 * 만들어 돌려줘요. 원본 파일은 저장하지 않으며 SVG 는 보안상 쓰지 않아요.
 *
 * get(url) → Promise<{ buf: Buffer, url: string } | null> 은 부르는 쪽이 넘겨요 (스크립트는 curl 재시도 포함).
 */
import sharp from "sharp";

export const MIN_SIZE = 32;

/** www.example.or.kr → m.example.or.kr (모바일 사이트에 앱 아이콘이 있는 경우가 많음) */
export function mobileHome(homepage) {
  try {
    const u = new URL(homepage);
    const host = u.hostname.replace(/^www\./, "");
    return `${u.protocol}//m.${host}/`;
  } catch {
    return null;
  }
}

/** 웹앱 manifest·MS 타일 등 고해상도 아이콘 후보 */
async function extraCandidates(html, base, get) {
  const out = [];
  const tile = html.match(/<meta\b[^>]*name\s*=\s*["']msapplication-TileImage["'][^>]*>/i)?.[0];
  const tileUrl = tile?.match(/\bcontent\s*=\s*["']([^"']+)["']/i)?.[1];
  if (tileUrl && !/\.svg/i.test(tileUrl)) {
    try {
      out.push({ url: new URL(tileUrl, base).href, hint: 144 });
    } catch {}
  }
  const manifestTag = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).find((t) => /rel\s*=\s*["']manifest["']/i.test(t));
  const manifestHref = manifestTag?.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
  if (manifestHref) {
    try {
      const murl = new URL(manifestHref, base).href;
      const res = await get(murl);
      const json = res ? JSON.parse(res.buf.toString("utf8")) : null;
      for (const icon of json?.icons ?? []) {
        if (!icon?.src || /\.svg/i.test(icon.src)) continue;
        const size = parseInt(String(icon.sizes ?? "").split(/\s+/).pop() ?? "", 10);
        out.push({ url: new URL(icon.src, murl).href, hint: Number.isFinite(size) ? size : 192 });
      }
    } catch {}
  }
  return out;
}

function parseIconLinks(html, base) {
  const out = [];
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    const attr = (name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, "i"))?.[1];
    const rel = (attr("rel") ?? "").toLowerCase();
    if (!rel.includes("icon") || rel.includes("mask-icon")) continue;
    const href = attr("href");
    if (!href || href.startsWith("data:")) continue;
    let url;
    try {
      url = new URL(href, base).href;
    } catch {
      continue;
    }
    if (/\.svg(\?|#|$)/i.test(url)) continue;
    const declared = parseInt(attr("sizes") ?? "", 10);
    out.push({ url, hint: Number.isFinite(declared) ? declared : rel.includes("apple-touch") ? 180 : 32 });
  }
  return out;
}

/** 홈페이지 헤더의 로고 <img> 후보 (src/class/id 에 logo 가 들어간 것, DOM 앞쪽 우선) */
function parseHeaderLogos(html, base) {
  const out = [];
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    const attr = (name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, "i"))?.[1];
    const src = attr("src");
    if (!src || src.startsWith("data:") || /\.svg(\?|#|$)/i.test(src)) continue;
    const hay = `${src} ${attr("class") ?? ""} ${attr("id") ?? ""}`;
    if (!/logo/i.test(hay) || /footer|foot_|btm|bottom|family|sns|banner|partner|award|cert/i.test(hay)) continue;
    try {
      out.push(new URL(src, base).href);
    } catch {}
    if (out.length >= 3) break;
  }
  return out;
}

/* ---------------- 이미지 해석 ---------------- */

function sniff(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8) return "jpg";
  if (buf.toString("ascii", 0, 3) === "GIF") return "gif";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (buf.readUInt16LE(0) === 0 && buf.readUInt16LE(2) === 1) return "ico";
  return null;
}

/** ICO 안에서 가장 큰 이미지를 꺼내 sharp 입력으로 변환 (PNG 내장 또는 24/32bpp BMP) */
function decodeIco(buf) {
  const count = buf.readUInt16LE(4);
  let best = null;
  for (let i = 0; i < count; i++) {
    const o = 6 + i * 16;
    if (o + 16 > buf.length) break;
    const w = buf[o] || 256;
    const bpp = buf.readUInt16LE(o + 6);
    const size = buf.readUInt32LE(o + 8);
    const off = buf.readUInt32LE(o + 12);
    if (off + size > buf.length) continue;
    if (!best || w > best.w || (w === best.w && bpp > best.bpp)) best = { w, bpp, size, off };
  }
  if (!best) return null;
  const data = buf.subarray(best.off, best.off + best.size);
  if (sniff(data) === "png") return sharp(data);

  const headerSize = data.readUInt32LE(0);
  const w = data.readInt32LE(4);
  const h = Math.abs(data.readInt32LE(8)) / 2;
  const bpp = data.readUInt16LE(14);
  if (![1, 4, 8, 24, 32].includes(bpp) || w <= 0 || h <= 0 || w > 512) return null;
  // 1/4/8bpp 는 팔레트(BGRx) 사용
  const paletteCount = bpp <= 8 ? data.readUInt32LE(32) || 1 << bpp : 0;
  const paletteStart = headerSize;
  const pixStart = headerSize + paletteCount * 4;
  const rowSize = Math.floor((bpp * w + 31) / 32) * 4;
  const andRow = Math.floor((w + 31) / 32) * 4;
  const andStart = pixStart + rowSize * h;
  const px = Buffer.alloc(w * h * 4);
  let maxAlpha = 0;
  for (let y = 0; y < h; y++) {
    const src = pixStart + (h - 1 - y) * rowSize;
    for (let x = 0; x < w; x++) {
      const d = (y * w + x) * 4;
      if (bpp >= 24) {
        const s = src + (x * bpp) / 8;
        if (s + 3 > data.length) return null;
        px[d] = data[s + 2];
        px[d + 1] = data[s + 1];
        px[d + 2] = data[s];
        px[d + 3] = bpp === 32 ? data[s + 3] : 255;
      } else {
        const bit = x * bpp;
        const byte = data[src + (bit >> 3)];
        if (byte == null) return null;
        const idx = (byte >> (8 - bpp - (bit & 7))) & ((1 << bpp) - 1);
        const p = paletteStart + idx * 4;
        px[d] = data[p + 2];
        px[d + 1] = data[p + 1];
        px[d + 2] = data[p];
        px[d + 3] = 255;
      }
      maxAlpha = Math.max(maxAlpha, px[d + 3]);
    }
  }
  // 알파 채널이 없으면 AND 마스크로 투명도 적용
  if (bpp !== 32 || maxAlpha === 0) {
    for (let y = 0; y < h; y++) {
      const row = andStart + (h - 1 - y) * andRow;
      for (let x = 0; x < w; x++) {
        const byte = data[row + (x >> 3)];
        const transparent = byte != null && (byte >> (7 - (x & 7))) & 1;
        px[(y * w + x) * 4 + 3] = transparent ? 0 : 255;
      }
    }
  }
  return sharp(px, { raw: { width: w, height: h, channels: 4 } });
}

export async function toImage(buf, minSize = MIN_SIZE) {
  const kind = sniff(buf);
  if (!kind) return null;
  const img = kind === "ico" ? decodeIco(buf) : sharp(buf, { animated: false });
  if (!img) return null;
  try {
    const rawPng = await img.png().toBuffer();
    // 거의 투명하거나 단색인 이미지는 제외
    const stats = await sharp(rawPng).stats();
    const alpha = stats.channels[3];
    if (alpha && alpha.mean < 8) return null;
    if (stats.channels.slice(0, 3).every((c) => c.stdev < 2)) return null;
    let png = rawPng;
    try {
      png = await sharp(rawPng).trim({ threshold: 10 }).png().toBuffer();
    } catch {
      /* trim 실패 시 원본 사용 */
    }
    const meta = await sharp(png).metadata();
    const rawMeta = await sharp(rawPng).metadata();
    const width = meta.width ?? 0;
    const height = meta.height ?? 0;
    const size = Math.min(width, height);
    if (size < minSize) return null;
    return {
      png,
      size,
      width,
      height,
      aspect: width / height,
      // 앱 아이콘처럼 원본이 정사각형인 경우를 위한 여백 유지본
      raw: { png: rawPng, size: Math.min(rawMeta.width ?? 0, rawMeta.height ?? 0), aspect: (rawMeta.width ?? 1) / (rawMeta.height ?? 1) },
    };
  } catch {
    return null;
  }
}

const isSquareish = (img) => img.aspect >= 0.66 && img.aspect <= 1.5;

/**
 * '심볼 + 기관명' 조합 로고에서 심볼만 잘라내요.
 * 공공기관 CI 는 보통 심볼이 색(파랑·주황 등)이고 기관명 글자는 검정·회색이라, 채도가 높은 픽셀이 모인 칸을 심볼로 봐요.
 * 그 칸이 정사각형에 가깝고 그림 전체보다 충분히 작을 때만 써요 (글자까지 색이면 가로로 길어져 안 써요).
 */
async function symbolOf(png) {
  try {
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: w, height: h } = info;
    let minX = w, minY = h, maxX = -1, maxY = -1, hits = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 128) continue;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (Math.max(r, g, b) - Math.min(r, g, b) <= 60) continue; // 흰색·회색·검정 글자는 건너뜀
        hits++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
    if (hits < 50 || maxX < 0) return null;
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const aspect = bw / bh;
    if (aspect < 0.66 || aspect > 1.5 || Math.min(bw, bh) < 32 || bw * bh > w * h * 0.7) return null;
    const pad = Math.round(Math.max(bw, bh) * 0.06);
    const left = Math.max(0, minX - pad);
    const top = Math.max(0, minY - pad);
    const cropped = await sharp(png)
      .extract({ left, top, width: Math.min(w - left, bw + pad * 2), height: Math.min(h - top, bh + pad * 2) })
      .png()
      .toBuffer();
    return { png: cropped, size: Math.min(bw, bh) };
  } catch {
    return null;
  }
}

/** 몇백 바이트짜리 '이동' 페이지(location.href·meta refresh)면 그 주소를 돌려줘요 */
function softRedirect(html, base) {
  if (html.length > 4000) return null;
  const m =
    html.match(/location\.(?:href\s*=|replace\(\s*)\s*["']([^"']+)["']/i) ??
    html.match(/<meta\b[^>]*http-equiv\s*=\s*["']refresh["'][^>]*content\s*=\s*["'][^"']*url\s*=\s*([^"'>\s]+)/i);
  if (!m) return null;
  try {
    return new URL(m[1], base).href;
  } catch {
    return null;
  }
}

const wideOf = (png) => sharp(png).resize(480, 120, { fit: "inside", withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer();

/**
 * 한 기관의 로고 찾기
 * @param {{ homepage: string, override?: string | { url?: string, kind?: "symbol" | "wordmark", crop?: { left: number, top: number, width: number, height: number }, wide?: string } | null, get: (url: string) => Promise<{ buf: Buffer, url: string } | null>, headerWide?: boolean }} opts
 *   override — 공식 CI 페이지 등에서 찾은 고해상도 로고 (scripts/logo-sources.json 또는 새 기관 제안의 logoUrl·wideLogoUrl)
 *   override.wide — 가로형(심볼+글자) 로고 이미지 주소
 *   headerWide — 홈페이지 헤더의 가로 로고도 가로형으로 쓸지 (기본 true). 헤더에는 기관 산하 서비스 로고가 걸린 경우가 많아,
 *                새 기관 자동 제안에서는 false — 가로형은 공식 CI 이미지(override.wide)로만
 * @returns {Promise<{ avatar: Buffer | null, size: number, source: string | null, wide: Buffer | null, wideSource: string | null }>}
 */
export async function findLogo({ homepage, override = null, get, headerWide = true }) {
  const out = { avatar: null, size: 0, source: null, wide: null, wideSource: null };
  const overrideUrl = typeof override === "string" ? override : override?.url;
  // 가로형 로고를 따로 지정한 경우 (CI 페이지의 '심볼+글자' 가로 조합 이미지) — 지정 이미지에서 만든 가로형보다 먼저
  const wideUrl = typeof override === "object" && override ? override.wide : null;

  let best = null;
  if (overrideUrl) {
    const res = await get(overrideUrl);
    let buf = res?.buf;
    // CI 페이지 이미지에 범례·버튼 등이 섞인 경우 심볼 영역만 잘라냄
    const crop = typeof override === "object" ? override.crop : null;
    if (buf && crop) {
      try {
        const meta = await sharp(buf, { animated: false }).metadata();
        const left = Math.max(0, Math.round(crop.left));
        const top = Math.max(0, Math.round(crop.top));
        const width = Math.min(Math.round(crop.width), (meta.width ?? 0) - left);
        const height = Math.min(Math.round(crop.height), (meta.height ?? 0) - top);
        if (width > 8 && height > 8) {
          buf = await sharp(buf, { animated: false }).extract({ left, top, width, height }).png().toBuffer();
        }
      } catch {
        /* 잘라내기 실패 시 원본 사용 */
      }
    }
    const img = buf ? await toImage(buf) : null;
    const kind = typeof override === "object" ? override.kind : null;
    if (img && isSquareish(img)) best = { ...img, source: overrideUrl };
    else if (img && kind !== "wordmark" && isSquareish(img.raw) && img.raw.size >= 64) {
      // 여백을 잘라내면 가로로 길어지는 정사각형 심볼·앱 아이콘은 원본 그대로 사용
      best = { png: img.raw.png, size: img.raw.size, source: overrideUrl };
    } else if (img && img.height >= 32) {
      // '심볼 + 기관명' 조합이면 심볼만 잘라 아바타로, 가로로 긴 조합은 가로형 로고로도 써요
      const sym = kind !== "wordmark" ? await symbolOf(img.png) : null;
      if (sym) best = { ...sym, source: overrideUrl };
      if ((img.aspect > 1.5 || !sym) && !wideUrl) {
        out.wide = await wideOf(img.png);
        out.wideSource = overrideUrl;
      }
    }
  }

  if (wideUrl && !out.wide) {
    const res = await get(wideUrl);
    const img = res ? await toImage(res.buf, 20) : null;
    if (img && img.aspect > 1.5) {
      out.wide = await wideOf(img.png);
      out.wideSource = wideUrl;
    }
  }

  if (!best || best.size < 128) {
    const candidates = [];
    let page = await get(homepage);
    const hop = page ? softRedirect(page.buf.toString("latin1"), page.url ?? homepage) : null;
    if (hop) page = (await get(hop)) ?? page;
    const base = page?.url ?? homepage;
    const origin = new URL(base).origin;
    if (page) {
      const html = page.buf.toString("latin1");
      candidates.push(...parseIconLinks(html, base), ...(await extraCandidates(html, base, get)));
      // 헤더 로고: 정사각형이면 아바타 후보, 가로형이면 상세 페이지 상단용 (headerWide 일 때만)
      if (!out.wide) {
        for (const url of parseHeaderLogos(html, base)) {
          const res = await get(url);
          const img = res ? await toImage(res.buf, 20) : null;
          if (!img) continue;
          if (isSquareish(img) && img.size >= 64) {
            candidates.push({ url, hint: img.size });
            break;
          }
          if (headerWide && img.aspect > 1.5 && img.height >= 20) {
            out.wide = await wideOf(img.png);
            out.wideSource = url;
            const sym = await symbolOf(img.png);
            if (sym && (!best || sym.size > best.size)) best = { ...sym, source: url };
            break;
          }
        }
      }
    }
    const mobile = mobileHome(base);
    const mpage = mobile ? await get(mobile) : null;
    if (mpage) {
      const html = mpage.buf.toString("latin1");
      candidates.push(...parseIconLinks(html, mpage.url), ...(await extraCandidates(html, mpage.url, get)));
    }
    candidates.push({ url: `${origin}/apple-touch-icon-precomposed.png`, hint: 152 });
    candidates.push({ url: `${origin}/apple-touch-icon.png`, hint: 180 });
    candidates.push({ url: `${origin}/favicon.ico`, hint: 32 });
    candidates.push({
      url: `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(origin)}&size=128`,
      hint: 96,
    });

    const seen = new Set();
    const ordered = candidates.filter((c) => !seen.has(c.url) && seen.add(c.url)).sort((a, b) => b.hint - a.hint);
    for (const c of ordered.slice(0, 8)) {
      const res = await get(c.url);
      if (!res) continue;
      const img = await toImage(res.buf);
      if (img && isSquareish(img) && (!best || img.size > best.size)) best = { ...img, source: c.url };
      else if (img && !isSquareish(img) && isSquareish(img.raw) && img.raw.size >= 64 && (!best || img.raw.size > best.size)) {
        // 정사각형 아이콘 안에 가로로 긴 마크가 든 경우 (여백째로 써요)
        best = { png: img.raw.png, size: img.raw.size, source: c.url };
      }
      if (best && best.size >= 128) break;
    }
  }

  if (best) {
    out.avatar = await sharp(best.png)
      .resize(128, 128, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    out.size = best.size;
    out.source = best.source;
  }
  return out;
}
