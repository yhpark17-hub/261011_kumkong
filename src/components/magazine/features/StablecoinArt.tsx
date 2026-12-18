import type { ReactNode } from "react";

/**
 * 스테이블코인 딥다이브의 그림 — 이 글을 위해 새로 그린 SVG (사진·남의 로고 없음)
 * 표지(코인과 투명 금고) · 빈 금고와 흔들린 은행 · 시장의 동전 더미
 */

const INK = "#0d253d";
const PURPLE = "#533afd";

function Frame({ w, h, label, children }: { w: number; h: number; label: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="block h-auto w-full">
      {children}
    </svg>
  );
}

/** 원화 동전 — 앞면에 ₩ */
function Won({ x, y, r, id }: { x: number; y: number; r: number; id: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <linearGradient id={`${id}-f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8f7bff" />
          <stop offset="1" stopColor="#4a2ff0" />
        </linearGradient>
      </defs>
      <ellipse cx={r * 0.1} cy={r * 0.06} rx={r} ry={r} fill="#2f1cb0" />
      <circle r={r} fill={`url(#${id}-f)`} />
      <circle r={r * 0.8} fill="none" stroke="#cfc6ff" strokeWidth={r * 0.045} strokeDasharray={`${r * 0.09} ${r * 0.11}`} strokeLinecap="round" />
      <g fill="none" stroke="#fff" strokeWidth={r * 0.12} strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${-r * 0.42} ${-r * 0.34} L${-r * 0.2} ${r * 0.36} L0 ${-r * 0.2} L${r * 0.2} ${r * 0.36} L${r * 0.42} ${-r * 0.34}`} />
        <path d={`M${-r * 0.52} ${-r * 0.06} H${r * 0.52}`} />
      </g>
    </g>
  );
}

/** 달러 동전 — 앞면에 $ (테라USD·USDC 는 달러에 묶인 코인이라 원화 동전과 구분해요) */
function Dollar({ x, y, r, id }: { x: number; y: number; r: number; id: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <linearGradient id={`${id}-f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7fdcae" />
          <stop offset="1" stopColor="#2f9e6b" />
        </linearGradient>
      </defs>
      <ellipse cx={r * 0.1} cy={r * 0.06} rx={r} ry={r} fill="#1f6b48" />
      <circle r={r} fill={`url(#${id}-f)`} />
      <circle r={r * 0.8} fill="none" stroke="#dcf8e8" strokeWidth={r * 0.045} strokeDasharray={`${r * 0.09} ${r * 0.11}`} strokeLinecap="round" />
      <path
        d={`M${r * 0.3} ${-r * 0.26} C${r * 0.18} ${-r * 0.44} ${-r * 0.32} ${-r * 0.44} ${-r * 0.32} ${-r * 0.16} C${-r * 0.32} ${r * 0.1} ${r * 0.34} ${-r * 0.08} ${r * 0.34} ${r * 0.19} C${r * 0.34} ${r * 0.46} ${-r * 0.2} ${r * 0.46} ${-r * 0.33} ${r * 0.26} M0 ${-r * 0.54} V${r * 0.56}`}
        fill="none"
        stroke="#fff"
        strokeWidth={r * 0.12}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/** 지폐 묶음 */
function Bills({ x, y, w = 92, h = 26 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx="4" fill="#bfe9cf" />
      <rect width={w} height={h} rx="4" fill="none" stroke="#3f9a68" strokeOpacity=".45" strokeWidth="1.5" />
      <rect x={w * 0.38} width={w * 0.24} height={h} fill="#fff" fillOpacity=".85" />
      <circle cx={w * 0.18} cy={h / 2} r={h * 0.2} fill="#3f9a68" fillOpacity=".45" />
      <circle cx={w * 0.82} cy={h / 2} r={h * 0.2} fill="#3f9a68" fillOpacity=".45" />
    </g>
  );
}

/** 국채 증서 */
function Bond({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect width="84" height="106" rx="7" fill="#fff" />
      <rect width="84" height="106" rx="7" fill="none" stroke="#f0a35e" strokeWidth="2" />
      <rect x="7" y="7" width="70" height="92" rx="4" fill="none" stroke="#f7cfa6" strokeWidth="1.5" />
      <text x="42" y="40" textAnchor="middle" fontSize="20" fontWeight="800" fill="#9a4a0b">
        국채
      </text>
      <path d="M18 54 H66 M18 64 H66 M18 74 H46" stroke="#e6c3a0" strokeWidth="3" strokeLinecap="round" />
      <circle cx="61" cy="82" r="9" fill="#ea2261" fillOpacity=".85" />
    </g>
  );
}

/** 표지 — 위에는 돌아다니는 코인, 아래에는 같은 값의 준비자산 */
export function CoverArt() {
  return (
    <Frame w={960} h={540} label="표지 그림. 위에는 원화 기호가 새겨진 보라색 디지털 코인 세 개가 떠 있고, 아래 투명한 금고에는 같은 값의 지폐 묶음과 국채 증서가 쌓여 있다. 둘 사이를 점선이 1 대 1로 잇는다">
      <defs>
        <linearGradient id="cv-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eae5ff" />
          <stop offset=".55" stopColor="#fbeef6" />
          <stop offset="1" stopColor="#ffe6cc" />
        </linearGradient>
        <linearGradient id="cv-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".92" />
          <stop offset="1" stopColor="#fff" stopOpacity=".5" />
        </linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#cv-sky)" />
      {/* 블록체인 — 이어진 칸 */}
      <g stroke={PURPLE} strokeOpacity=".28" strokeWidth="3" fill="#fff" fillOpacity=".55">
        <path d="M60 138 H900" fill="none" strokeDasharray="2 12" strokeLinecap="round" />
        {[92, 222, 692, 822].map((x) => (
          <rect key={x} x={x} y="108" width="60" height="60" rx="14" />
        ))}
      </g>
      <g stroke={PURPLE} strokeOpacity=".35" strokeWidth="4" strokeLinecap="round">
        {[92, 222, 692, 822].map((x) => (
          <path key={x} d={`M${x + 16} 130 H${x + 44} M${x + 16} 146 H${x + 34}`} />
        ))}
      </g>
      <Won x={360} y={142} r={58} id="cv-a" />
      <Won x={480} y={126} r={78} id="cv-b" />
      <Won x={606} y={142} r={58} id="cv-c" />
      {/* 1 대 1 연결선 */}
      <g stroke={INK} strokeOpacity=".45" strokeWidth="3" strokeDasharray="4 9" strokeLinecap="round">
        <path d="M360 212 V300" />
        <path d="M480 216 V300" />
        <path d="M606 212 V300" />
      </g>
      <g transform="translate(480 258)">
        <rect x="-54" y="-21" width="108" height="42" rx="21" fill={INK} />
        <text textAnchor="middle" y="8" fontSize="22" fontWeight="800" fill="#fff">
          1 : 1
        </text>
      </g>
      {/* 투명 금고 */}
      <ellipse cx="480" cy="506" rx="290" ry="18" fill={INK} fillOpacity=".12" />
      <rect x="216" y="300" width="528" height="196" rx="26" fill="url(#cv-glass)" stroke="#b9b0f5" strokeWidth="4" />
      <g>
        {[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => <Bills key={`${r}-${c}`} x={248 + c * 98} y={452 - r * 32} />))}
      </g>
      <Bond x={556} y={376} s={0.94} />
      <Bond x={642} y={376} s={0.94} />
      <path d="M240 322 H420" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeOpacity=".9" />
    </Frame>
  );
}

/** 비어 있던 금고 — 테라 */
export function EmptyVaultArt() {
  return (
    <Frame w={480} h={252} label="달러 코인은 공중에 떠 있는데 아래 점선으로 그린 금고는 비어 있고, 금고 옆에 다른 코인이 깨져 떨어지는 그림">
      <rect width="480" height="252" fill="#fdeef3" />
      <ellipse cx="206" cy="232" rx="150" ry="10" fill={INK} fillOpacity=".1" />
      <rect x="76" y="132" width="260" height="96" rx="16" fill="#fff" fillOpacity=".8" stroke="#e6a9bd" strokeWidth="3" strokeDasharray="8 8" />
      <path d="M96 208 H316" stroke="#f1d3dd" strokeWidth="4" strokeLinecap="round" />
      <text x="206" y="188" textAnchor="middle" fontSize="17" fontWeight="700" fill="#a8325a">
        코인 값만큼의 돈이 없어요
      </text>
      <Dollar x={206} y={72} r={44} id="ev-a" />
      <path d="M262 72 C300 66 322 74 346 90" stroke="#a8325a" strokeWidth="3" strokeDasharray="4 8" strokeLinecap="round" fill="none" />
      <g transform="translate(392 122) rotate(18)">
        <circle r="38" fill="#ffc7a1" />
        <path d="M-6 -38 L8 -12 L-10 6 L6 38" stroke="#fdeef3" strokeWidth="7" fill="none" strokeLinejoin="round" />
        <circle r="38" fill="none" stroke="#d97a3c" strokeWidth="3" />
      </g>
      <path d="M392 176 V204 M380 194 L392 206 L404 194" stroke="#d97a3c" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

/** 돈은 있었지만 맡긴 은행이 흔들렸어요 — USDC */
export function ShakyBankArt() {
  return (
    <Frame w={480} h={252} label="지폐와 국채가 가득 찬 투명한 금고에서 지폐 한 묶음이 빠져나와, 금이 간 은행 건물 안에 갇혀 있는 그림">
      <rect width="480" height="252" fill="#eef3ff" />
      <ellipse cx="240" cy="234" rx="210" ry="10" fill={INK} fillOpacity=".1" />
      <rect x="34" y="132" width="216" height="98" rx="16" fill="#fff" fillOpacity=".85" stroke="#b9b0f5" strokeWidth="3" />
      {[0, 1].map((r) => [0, 1].map((c) => <Bills key={`${r}-${c}`} x={48 + c * 64} y={196 - r * 26} w={60} h={21} />))}
      <Bond x={184} y={148} s={0.68} />
      <Dollar x={142} y={72} r={42} id="sb-a" />
      <path d="M262 178 H300 M290 168 L302 178 L290 188" stroke="#4a6bd0" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g transform="rotate(4 384 160)">
        <path d="M312 108 L384 66 L456 108 Z" fill="#7f95c9" />
        <rect x="318" y="108" width="132" height="14" fill="#5f78b4" />
        <rect x="326" y="122" width="116" height="92" fill="#dbe5fb" />
        {[334, 362, 396, 424].map((x) => (
          <rect key={x} x={x} y="122" width="12" height="92" fill="#a9bbe3" />
        ))}
        <rect x="314" y="214" width="140" height="14" fill="#5f78b4" />
        <path d="M392 68 L380 100 L398 130 L378 168 L394 214" stroke="#eef3ff" strokeWidth="6" fill="none" strokeLinejoin="round" />
      </g>
      <Bills x={348} y={176} w={70} h={24} />
    </Frame>
  );
}

/** 시장의 동전 더미 — 거의 전부 달러예요 (지름·높이는 비율이 아니라 장면) */
export function DollarPileArt() {
  return (
    <Frame w={960} h={300} label="초록빛 달러 코인이 산처럼 쌓인 옆에, 보라색 원화 코인 하나가 아직 점선으로만 그려져 있는 그림">
      <defs>
        <linearGradient id="dp-bg" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e7f6ee" />
          <stop offset="1" stopColor="#efeaff" />
        </linearGradient>
      </defs>
      <rect width="960" height="300" fill="url(#dp-bg)" />
      <ellipse cx="330" cy="272" rx="270" ry="14" fill={INK} fillOpacity=".1" />
      {[
        [120, 5],
        [200, 8],
        [280, 10],
        [360, 9],
        [440, 7],
        [520, 4],
      ].map(([x, n]) =>
        Array.from({ length: n }, (_, i) => (
          <g key={`${x}-${i}`} transform={`translate(${x} ${262 - i * 18})`}>
            <path d="M-38 0 V8 A38 11 0 0 0 38 8 V0 Z" fill="#2b7a55" />
            <ellipse rx="38" ry="11" fill="#5cbd8c" />
            {i === n - 1 && (
              <text textAnchor="middle" y="6" fontSize="18" fontWeight="800" fill="#e9fff3">
                $
              </text>
            )}
          </g>
        )),
      )}
      <g transform="translate(768 168)">
        <circle r="66" fill="#fff" fillOpacity=".6" stroke={PURPLE} strokeWidth="4" strokeDasharray="9 11" strokeLinecap="round" />
        <g fill="none" stroke={PURPLE} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-28 -22 L-13 24 L0 -13 L13 24 L28 -22" />
          <path d="M-34 -4 H34" />
        </g>
        <ellipse cy="98" rx="60" ry="8" fill={INK} fillOpacity=".08" />
      </g>
    </Frame>
  );
}
