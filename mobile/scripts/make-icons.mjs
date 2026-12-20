// 금콩 로고 '어긋난 콩'(src/lib/logo-mark.json)으로 앱 아이콘·스플래시·알림 그림과 사이트의 홈 화면 아이콘을 만든다.
// 실행: mobile 폴더에서 `node scripts/make-icons.mjs` (sharp는 사이트 node_modules 것을 씀)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const site = (...parts) => join(here, "..", "..", "src", ...parts);
const out = (name) => join(here, "..", "assets", "images", name);

// 선으로 그린 콩(line)과 왼쪽 아래로 비켜난 노란 면(fill) — 한 변 M.box 인 칸에 꼭 맞게 그려져 있다
const M = JSON.parse(readFileSync(site("lib", "logo-mark.json"), "utf8"));
// 파비콘은 작게 보이므로 콩을 키우고 선을 굵게 한 그림을 따로 쓴다
const favicon = readFileSync(site("app", "icon.svg"), "utf8");

const fill = (color) => `<path d="${M.fill}" fill="${color}"/>`;
const line = (color) =>
  `<path d="${M.line}" fill="none" stroke="${color}" stroke-width="${M.lineWidth}" stroke-linejoin="round"/>`;
const mark = (lineColor = M.ink) => fill(M.yellow) + line(lineColor);

// 한 가지 색으로만 그릴 때(안드로이드 테마 아이콘·알림): 면과 선을 같은 색으로 겹친다. 오른쪽 위의 초승달 틈이 그대로 남는다
const mono = fill("#fff") + line("#fff");

// 그림을 100칸짜리 정사각 한가운데에, 한 변의 share 만큼 차지하게 놓는다
const place = (inner, share) =>
  `<g transform="translate(50 50) scale(${(share * 100) / M.box}) translate(${-M.box / 2} ${-M.box / 2})">${inner}</g>`;
const svg = (inner, ground) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${
    ground ? `<rect width="100" height="100" fill="${ground}"/>` : ""
  }${inner}</svg>`;

// box: 그 SVG 의 viewBox 한 변. ground 를 주면 투명한 곳 없이 그 색으로 채운다(iOS 아이콘은 투명하면 안 된다)
const render = (src, size, file, { box = 100, ground } = {}) => {
  const image = sharp(Buffer.from(src), { density: (72 * size) / box }).resize(size, size);
  return (ground ? image.flatten({ background: ground }) : image).png().toFile(file);
};

const ICON = 0.64; // 아이콘에서 콩이 차지하는 폭
const ADAPTIVE = 0.44; // 안드로이드 적응형 아이콘: 어떤 모양으로 깎여도 남는 가운데 원(지름 61%) 안에 들어가게

await Promise.all([
  // iOS: 모서리는 시스템이 깎으므로 꽉 찬 사각형
  render(svg(place(mark(), ICON), M.cream), 1024, out("icon.png"), { ground: M.cream }),
  render(svg(place(mark(), ADAPTIVE)), 1024, out("android-icon-foreground.png")),
  render(svg("", M.cream), 1024, out("android-icon-background.png"), { ground: M.cream }),
  render(svg(place(mono, ADAPTIVE)), 1024, out("android-icon-monochrome.png")),
  // 스플래시: 밝은 화면용(먹색 선)과 어두운 화면용(크림색 선) — 바탕색은 app.json
  render(svg(place(mark(), 0.76)), 512, out("splash-icon.png")),
  render(svg(place(mark(M.cream), 0.76)), 512, out("splash-icon-dark.png")),
  // Android 알림 아이콘: 흰색 실루엣 + 투명 바탕 (96×96)
  render(svg(place(mono, 0.86)), 96, out("notification-icon.png")),
  render(favicon, 64, out("favicon.png"), { box: 512 }),
  // 사이트를 아이폰 홈 화면에 추가했을 때의 아이콘
  render(svg(place(mark(), ICON), M.cream), 180, site("app", "apple-icon.png"), { ground: M.cream }),
]);
console.log("아이콘을 만들었어요: assets/images/ · 사이트 src/app/apple-icon.png");
