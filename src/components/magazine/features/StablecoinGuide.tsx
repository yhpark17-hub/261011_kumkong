"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, BookOpen, Check, ChevronDown, Landmark, Minus, Plus, X } from "lucide-react";
import { cn } from "../../ui";
import { GuideShell, TryHint, anim, useGuideGo, type GuideChapter } from "./GuideShell";

/**
 * 논술·면접 딥다이브 — 스테이블코인.
 * 스테이블코인이 무엇인지 → 언제 무너지는지 → 한국의 법안 → 금융공기업이 맡은 다섯 가지 역할(감독·발행·보관·결제·보호) 순서로 읽어요.
 * 스테이블코인을 처음 듣는 사람도 따라올 수 있게, 낯선 말은 처음 나오는 자리에서 괄호로 짧게 풀어요 (점선 밑줄 말풀이는 덤).
 * 숫자는 2026-12-18 기준으로 원문과 대조한 것만 써요. 출처는 마지막 장 끝 목록(REFS)으로 모아요.
 * 법안은 국회 심사 중이라 ‘정부안’·‘발의안’이라고 써요. 확인된 사실이 아닌 문장(금콩 풀이·전망)만 따로 표시해요.
 * 특정 코인·회사를 사고팔라고 권하지 않아요. 그림은 금콩 그림체 장면(public/magazine/stablecoin)을 써요.
 */

/* 장 번호 */
const CH = { intro: 0, what: 1, market: 2, risk: 3, three: 4, law: 5, map: 6, essay: 7, wrap: 8 } as const;

/* ------------------------------------------------------------------ */
/* 말풀이 — 점선 밑줄 말을 누르면 아래에 뜻이 떠요                            */
/* ------------------------------------------------------------------ */

const GLOSS = {
  블록체인: "거래 기록을 여러 컴퓨터가 똑같이 나눠 갖고 서로 맞춰 보는 장부예요. 한 곳이 몰래 고치기 어려워요.",
  전자지갑: "코인이나 토큰을 담아 두는 디지털 지갑이에요. 은행이나 거래소를 거치지 않고 혼자 만드는 것은 ‘개인 지갑’이라고 불러요.",
  준비자산: "코인을 돈으로 바꿔 주려고 발행사가 따로 쌓아 두는 예금·국채 같은 자산이에요.",
  상환: "코인을 돌려주고 원래의 돈으로 되돌려 받는 일이에요.",
  발행잔액: "지금까지 발행한 코인에서, 돈으로 바꿔 주고 없앤 코인을 뺀 양이에요. 지금 시중에 남아 있는 코인의 합계예요.",
  단기국채: "나라가 돈을 빌리며 써 주는 증서(국채) 가운데 만기가 1년 안팎으로 짧은 것이에요. 금방 현금으로 바꿀 수 있고 값이 덜 흔들려요.",
  디페깅: "1코인 = 1달러(1원)로 고정해 둔 값(페그)이 깨져, 시장에서 그보다 싸거나 비싸게 거래되는 일이에요.",
  코인런: "코인을 돈으로 바꿔 달라는 요구가 한꺼번에 몰리는 일이에요. 은행에 예금을 찾으러 몰려가는 뱅크런과 같은 현상이에요.",
  예금토큰: "은행 예금을 블록체인 위에서 쓸 수 있게 바꾼 디지털 증표예요. 돈을 돌려줄 책임은 예금을 받은 은행이 져요.",
  CBDC: "중앙은행이 직접 발행하는 디지털화폐예요. 온 국민이 쓰는 ‘범용’과, 은행끼리 정산할 때만 쓰는 ‘기관용’으로 나뉘어요.",
  지급준비금: "은행이 예금의 일부를 한국은행에 맡겨 두는 돈이에요. 은행끼리 주고받을 돈을 이 계좌에서 옮겨 정산해요.",
  컨소시엄: "여러 회사가 함께 돈을 내고 한 사업을 하려고 만든 모임이에요.",
  인가: "법이 정한 조건을 갖췄는지 심사해, 정부가 영업을 허가하는 일이에요. 등록보다 조건이 까다로워요.",
  도산절연: "회사가 망해도 따로 떼어 둔 자산은 다른 채권자(돈을 받을 권리가 있는 쪽)가 가져가지 못하게 법으로 막아 두는 장치예요.",
  시행령: "법이 큰 틀만 정하고 자세한 기준은 정부에 맡길 때, 정부가 만드는 규칙이에요.",
  금산분리: "금융회사와 일반 기업이 서로를 지배하지 못하게 떼어 놓는 원칙이에요. 기업이 고객 돈을 마음대로 쓰는 일을 막으려는 거예요.",
  자금세탁방지: "범죄로 번 돈이 깨끗한 돈처럼 섞이지 못하게, 고객이 누구인지 확인하고 수상한 거래를 신고하는 제도예요. 영어 약자로 AML이라고 해요.",
  환치기: "은행을 거치지 않고 나라 사이에 돈을 몰래 보내 주고 받아 주는 불법 외환거래예요.",
  토큰증권: "주식·채권 같은 증권을 블록체인 같은 분산원장에 기록한 것이에요. 2027년 2월 4일부터 제도가 시행될 예정이에요.",
  수탁: "남의 자산을 맡아 안전하게 보관하고 관리해 주는 일이에요.",
  개념검증: "실제 서비스를 내놓기 전에, 기술이 정말 되는지 작은 규모로 시험해 보는 일이에요. 영어 약자로 PoC라고 해요.",
  시뇨리지: "화폐를 만들어 내는 쪽이 얻는 이익이에요. 원래는 중앙은행이 돈을 찍어 얻는 이익을 뜻하는데, 코인 발행사가 준비자산에서 얻는 이자 수익도 이 말로 설명하곤 해요.",
  "화폐의 단일성": "어느 은행의 1만 원이든 똑같이 1만 원으로 통하는 성질이에요. 국제결제은행(BIS)이 좋은 화폐의 조건으로 꼽아요.",
  외화표시채권: "원화가 아니라 달러 같은 외국 돈으로 빌리고 갚는 채권이에요.",
  스마트계약: "‘이 조건이 맞으면 돈을 보낸다’ 같은 약속을 프로그램으로 적어 두어, 조건이 맞을 때 저절로 실행되게 한 것이에요.",
} as const;

type GlossKey = keyof typeof GLOSS;

const GlossCtx = createContext<(k: GlossKey) => void>(() => {});

/** 뜻을 볼 수 있는 말 */
function W({ k, children }: { k: GlossKey; children?: ReactNode }) {
  const open = useContext(GlossCtx);
  return (
    <span
      role="button"
      tabIndex={0}
      onClick={() => open(k)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open(k);
        }
      }}
      className="cursor-help border-b border-dashed border-primary/70 font-semibold text-ink hover:bg-ev-written-soft"
    >
      {children ?? k}
    </span>
  );
}

function GlossLayer({ children }: { children: ReactNode }) {
  const [k, setK] = useState<GlossKey | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!k) return;
    const close = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node)) setK(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setK(null);
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [k]);
  return (
    <GlossCtx.Provider value={setK}>
      {children}
      {k && (
        <div ref={panel} role="dialog" aria-label={`${k} 뜻`} className="fixed inset-x-3 bottom-36 z-[75] mx-auto max-w-md rounded-2xl bg-brand-dark px-4 py-3.5 text-on-primary shadow-level-2 md:bottom-8 motion-safe:animate-[kk-fade-in_.2s_ease-out]">
          <div className="flex items-start justify-between gap-3">
            <p className="type-caption font-bold text-on-primary/75">{k} · 이 말의 뜻</p>
            <button type="button" onClick={() => setK(null)} aria-label="닫기" className="-m-1 p-1 text-on-primary/80">
              <X className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
          <p className="mt-1 type-body-md [word-break:keep-all]">{GLOSS[k]}</p>
        </div>
      )}
    </GlossCtx.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* 공통 조각                                                             */
/* ------------------------------------------------------------------ */

type Kind = "view" | "outlook";

const KIND: Record<Kind, { label: string; cls: string }> = {
  view: { label: "금콩 풀이", cls: "bg-[#ffe6cc] text-[#9a4a0b]" },
  outlook: { label: "전망·계획", cls: "bg-[#e3f5ea] text-[#1d6e43]" },
};

function Tag({ kind }: { kind: Kind }) {
  return <span className={cn("inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] leading-4 font-bold whitespace-nowrap", KIND[kind].cls)}>{KIND[kind].label}</span>;
}

/** 굵게 — 숫자와 핵심 말 */
function B({ children }: { children: ReactNode }) {
  return <strong className="font-bold text-ink">{children}</strong>;
}

/** 형광펜 — 한 대목에 한 번, 꼭 기억할 문장 */
function M({ children }: { children: ReactNode }) {
  return <mark className="rounded-[2px] bg-transparent bg-[linear-gradient(transparent_58%,#ffe58a_58%)] font-bold text-ink [box-decoration-break:clone]">{children}</mark>;
}

/** 본문 문단 (큰 글씨) */
function P({ children }: { children: ReactNode }) {
  return <p className="type-body-lg leading-[1.85] text-ink-secondary ko-justify">{children}</p>;
}

/** 그래서 — 숫자 다음에 붙는 ‘무슨 뜻이냐’ 한 줄 */
function So({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl bg-ev-written-soft px-3.5 py-2.5">
      <p className="flex gap-2 type-body-md leading-relaxed text-ink [word-break:keep-all]">
        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-primary" strokeWidth={2.6} />
        <span>
          <b className="text-primary-text">그래서 · </b>
          {children}
        </span>
      </p>
    </div>
  );
}

/** 장 첫머리 — 이 장의 요점 */
function Gist({ items }: { items: ReactNode[] }) {
  return (
    <aside className="rounded-2xl border border-brand-dark/10 bg-canvas px-4 py-3.5 shadow-level-1">
      <p className="type-micro-cap text-primary-text">이 장의 요점</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((x, i) => (
          <li key={i} className="flex gap-2 type-body-md text-ink [word-break:keep-all]">
            <Check className="mt-1 h-4 w-4 shrink-0 text-primary" strokeWidth={2.6} />
            <span>{x}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/** 장 안의 소제목 */
function Sub({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <div id={id} className="scroll-mt-36 border-t border-hairline pt-6">
      <h3 className="type-heading-md text-ink [word-break:keep-all]">{children}</h3>
    </div>
  );
}

/** 사실과 섞이지 않게 — 금콩 풀이·전망 칸 */
function Note({ children, title, kind = "view" }: { children: ReactNode; title?: string; kind?: Kind }) {
  return (
    <aside className={cn("rounded-2xl px-4 py-3.5", kind === "view" ? "bg-[#fff4e8] text-[#5f3006]" : "bg-[#eaf7ef] text-[#174f31]")}>
      <div className="flex items-center justify-between gap-2">
        <p className="type-body-md font-bold [word-break:keep-all]">{title ?? "쉽게 말하면"}</p>
        <Tag kind={kind} />
      </div>
      <div className="mt-1.5 space-y-1.5 type-body-md leading-relaxed ko-justify">{children}</div>
    </aside>
  );
}

/** 금콩 그림체 장면 그림 + 한 줄 설명 (public/magazine/stablecoin) */
function Pic({ src, alt, caption }: { src: string; alt: string; caption?: ReactNode }) {
  return (
    <figure className="overflow-hidden rounded-2xl bg-canvas shadow-level-1">
      {/* eslint-disable-next-line @next/next/no-img-element -- 금콩 장면 그림 (public/magazine/stablecoin) */}
      <img src={`/magazine/stablecoin/${src}.webp`} width={1200} height={675} alt={alt} loading="lazy" decoding="async" className="block h-auto w-full" />
      {caption && <figcaption className="px-4 py-2.5 type-body-md text-ink-secondary [word-break:keep-all]">{caption}</figcaption>}
    </figure>
  );
}

/** 막대 — 값은 항상 글자로 함께 (막대는 0에서 시작) */
function Bars({ title, rows, max, note }: { title: string; rows: { k: string; v: number; show: string; hi?: boolean }[]; max: number; note?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
      <p className="type-body-md font-bold text-ink [word-break:keep-all]">{title}</p>
      <div className="mt-2.5 space-y-2">
        {rows.map((x) => (
          <div key={x.k}>
            <div className="flex items-baseline justify-between gap-2 type-caption text-ink-secondary">
              <span className="[word-break:keep-all]">{x.k}</span>
              <span className="tabular font-semibold text-ink">{x.show}</span>
            </div>
            <div className="mt-0.5 h-2.5">
              <div className={cn("h-full rounded-r", x.hi ? "bg-primary" : "bg-primary/35")} style={{ width: `${Math.max(1.5, (x.v / max) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
      {note && <p className="mt-2.5 type-caption text-ink-mute [word-break:keep-all]">{note}</p>}
    </div>
  );
}

/** 돈의 흐름 — 순서대로 전부 펼쳐 보여요 */
function Path({ title, steps }: { title: string; steps: { name: string; text: ReactNode }[] }) {
  return (
    <div className="rounded-2xl bg-canvas px-5 py-5 shadow-level-1">
      <p className="type-heading-sm text-ink [word-break:keep-all]">{title}</p>
      <ol className="mt-3.5">
        {steps.map((s, i) => (
          <li key={s.name} className="flex gap-3">
            <div className="flex w-8 shrink-0 flex-col items-center">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-dark tabular type-caption font-bold text-on-primary">{i + 1}</span>
              {i < steps.length - 1 && (
                <span className="flex w-full flex-1 flex-col items-center py-1 text-primary" aria-hidden>
                  <span className="w-0.5 flex-1 bg-primary/25" />
                  <ArrowDown className="-mt-1 h-3.5 w-3.5" strokeWidth={2.6} />
                </span>
              )}
            </div>
            <div className={cn("min-w-0 flex-1 pt-1", i < steps.length - 1 && "pb-4")}>
              <p className="type-body-md font-bold text-ink [word-break:keep-all]">{s.name}</p>
              <p className="mt-1 type-body-md leading-relaxed text-ink-secondary ko-justify">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** 숫자 칸 */
function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
      <p className="type-caption font-semibold text-ink-mute [word-break:keep-all]">{label}</p>
      <p className="mt-1 tabular text-[24px] leading-tight font-extrabold tracking-[-0.02em] text-ink">{value}</p>
      {sub && <p className="mt-0.5 type-caption text-ink-secondary [word-break:keep-all]">{sub}</p>}
    </div>
  );
}

/** 쟁점 하나 — 질문을 제목으로, 양쪽 주장을 나란히 */
function Issue({ n, q, sides, hint }: { n: number; q: string; sides: { who: string; body: ReactNode }[]; hint: ReactNode }) {
  return (
    <section className="space-y-2.5 border-t border-dashed border-hairline pt-4">
      <h4 className="flex gap-2 type-heading-sm text-ink [word-break:keep-all]">
        <span className="shrink-0 text-primary-text">Q{n}.</span>
        <span>{q}</span>
      </h4>
      <div className="grid gap-2 md:grid-cols-2">
        {sides.map((s) => (
          <div key={s.who} className="rounded-2xl bg-canvas px-4 py-3 shadow-level-1">
            <p className="type-caption font-bold text-primary-text">{s.who}</p>
            <p className="mt-1 type-body-md leading-relaxed text-ink-secondary ko-justify">{s.body}</p>
          </div>
        ))}
      </div>
      <Note title="답안 방향">{hint}</Note>
    </section>
  );
}

/** 장 끝 한 줄 */
function Remember({ children }: { children: ReactNode }) {
  return (
    <aside className="rounded-2xl bg-brand-dark px-5 py-4 text-on-primary">
      <p className="type-micro-cap text-on-primary/70">이 장 한 줄 요약</p>
      <p className="mt-1 type-heading-sm [word-break:keep-all]">{children}</p>
    </aside>
  );
}

function GoChip({ to, children }: { to: number; children: ReactNode }) {
  const go = useGuideGo();
  return (
    <button type="button" onClick={() => go(to, true)} className={cn("inline-flex items-center gap-1 rounded-full bg-canvas px-3 py-1.5 type-caption font-semibold text-primary-text shadow-level-1 hover:bg-ev-written-soft", anim)}>
      {children}
      <ArrowRight className="h-3 w-3" strokeWidth={2.4} />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* 표지                                                                 */
/* ------------------------------------------------------------------ */

const OUTLINE = [
  { title: "스테이블코인이 뭐길래 뉴스에 자주 나올까?", hint: "값이 안 변하게 만든 코인, 2027년 1월 시행되는 미국 법, 국회에서 멈춘 한국 법안" },
  { title: "스테이블코인은 어떻게 1원으로 유지될까?", hint: "발행과 상환, 그리고 준비자산" },
  { title: "누가 쓰고, 발행사는 어떻게 돈을 벌까?", hint: "2,766억 달러 시장, 이자는 누가 가져갈까" },
  { title: "스테이블코인 값은 언제 무너질까?", hint: "테라USD, USDC, 그리고 코인런 계산기" },
  { title: "스테이블코인·예금토큰·CBDC는 뭐가 다를까?", hint: "돈을 돌려줄 책임이 누구에게 있는지로 나눠요" },
  { title: "한국의 법안은 어디까지 왔을까?", hint: "은행 과반, 이자 금지, 해외 코인" },
  { title: "금융공기업은 무슨 일을 맡을까?", hint: "다섯 가지 역할을 맡은 여덟 곳과 주택금융공사" },
  { title: "논술·면접에서는 어떻게 쓸까?", hint: "답안 뼈대, 필기 개념, 기관별 질문" },
  { title: "핵심만 다시 정리하면?", hint: "숫자, 일정, 틀리기 쉬운 표현, 확인한 자료" },
];

function Cover() {
  const go = useGuideGo();
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[1.35fr_1fr]">
        <div className="overflow-hidden rounded-3xl shadow-level-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- 글 표지 그림 (public/magazine/stablecoin) */}
          <img
            src="/magazine/stablecoin/cover.webp"
            width={1280}
            height={720}
            alt="표지 — ‘코인인데 값이 안 변한다?’라는 제목 옆에서, 저울 한쪽에는 원화 코인이, 다른 쪽에는 지폐 묶음이 올라가 수평을 이루고, 뒤에는 지폐와 채권이 든 투명 금고가 있는 그림"
            className="block h-auto w-full"
          />
        </div>
        <div className="flex flex-col gap-2.5">
          <p className="type-body-md text-ink-secondary ko-justify">아홉 장으로 나눴어요. 1~4장은 스테이블코인의 뜻과 위험, 5~6장은 예금토큰·CBDC와의 차이와 한국의 법안, 7장은 금융공기업의 역할, 8~9장은 논술·면접 정리예요.</p>
          <button type="button" onClick={() => go(CH.intro, true)} className={cn("flex items-center gap-3 rounded-2xl bg-brand-dark px-4 py-3.5 text-left text-on-primary shadow-level-1", anim)}>
            <BookOpen className="h-6 w-6 shrink-0" strokeWidth={2} />
            <span className="min-w-0 flex-1">
              <span className="block type-body-md font-bold">처음부터 읽기</span>
              <span className="block type-caption text-on-primary/80">코인을 전혀 몰라도 괜찮아요 · 9장</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          </button>
          <button type="button" onClick={() => go(CH.map, true)} className={cn("flex items-center gap-3 rounded-2xl bg-canvas px-4 py-3 text-left text-ink shadow-level-1 hover:bg-ev-written-soft", anim)}>
            <Landmark className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} />
            <span className="min-w-0 flex-1">
              <span className="block type-body-md font-bold">금융공기업 편으로 바로 가기</span>
              <span className="block type-caption text-ink-mute">기관 아홉 곳이 지금 하는 일</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-mute" strokeWidth={2.2} />
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-canvas/90 p-4 shadow-level-1 backdrop-blur sm:p-5">
        <p className="type-heading-sm text-ink">목차</p>
        <ol className="mt-3 divide-y divide-hairline">
          {OUTLINE.map((x, i) => (
            <li key={x.title}>
              <button type="button" onClick={() => go(i, true)} className="group flex w-full min-w-0 items-center gap-3 py-2.5 text-left">
                <span className={cn("inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full tabular type-caption font-bold group-hover:bg-ev-written-soft group-hover:text-primary-text", i === CH.map ? "bg-brand-dark text-on-primary" : "bg-canvas-soft text-ink")}>{i + 1}</span>
                <span className="min-w-0">
                  <span className="block type-body-md font-semibold text-ink [word-break:keep-all] group-hover:text-primary-text">{x.title}</span>
                  <span className="block type-caption text-ink-mute [word-break:keep-all]">{x.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-2xl bg-canvas/70 px-4 py-3 type-caption text-ink-secondary">
        <p className="[word-break:keep-all]">
          <span className="border-b border-dashed border-primary/70">점선 밑줄</span>이 있는 말은 누르면 뜻이 나와요. 2026년 12월 18일 기준이고, 연도가 없는 날짜는 모두 2026년이에요. 확인한 자료는 마지막 장 끝에 모아 뒀어요. 한국의 법안은 아직 국회 심사 중이라 내용이 바뀔 수 있어요. 확인된 사실이 아니라 금콩의 해석이거나 앞으로의 전망·계획인 내용에는 아래 두 가지 표시를 붙였어요.
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {(Object.keys(KIND) as Kind[]).map((k) => (
            <Tag key={k} kind={k} />
          ))}
        </div>
        <p className="mt-1.5 [word-break:keep-all]">특정 코인이나 회사를 사고팔라고 권하는 글이 아니에요.</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. 들어가며                                                           */
/* ------------------------------------------------------------------ */

/** 금융공기업이 맡는 다섯 가지 역할 (7장에서 기관별로 다시 봐요) */
const FIVE = [
  { k: "감독", who: "한국은행 · 금융감독원", text: "정부안에서는 금융위원회가 발행을 허가해요. 한국은행은 코인이 늘어도 금리 정책이 통하는지를 살피고, 금융감독원은 금융회사가 규칙을 지키는지 검사하는 기관이에요" },
  { k: "발행", who: "IBK기업은행", text: "은행들이 함께 코인을 발행하게 되면 참여할 수 있는 후보예요 (아직 미정)" },
  { k: "보관", who: "예탁결제원", text: "코인 값만큼 쌓아 둔 자산을 맡아 보관하는 일을 준비하고 있어요" },
  { k: "결제", who: "금융결제원 · 코스콤 · 조폐공사", text: "코인을 가게와 증권시장에서 결제에 쓰는 방법을 시험하고 있어요" },
  { k: "보호", who: "예금보험공사", text: "디지털로 바뀐 돈을 어디까지 보호할지 검토하고 있어요" },
];

function IntroChapter() {
  return (
    <div className="space-y-5">
      <P>
        비트코인 같은 코인(가상자산)은 값이 하루에도 크게 오르내려요. 스테이블코인은 달라요. ‘안정된’이라는 뜻의 영어 스테이블(stable)이 이름에 붙은 것처럼, <M>1개 값이 늘 1달러나 1원이 되도록 만든 코인</M>이에요. 값이 거의 변하지 않으니, 투자 대상이라기보다 물건값을 내거나 돈을 보내는 수단으로 쓰려는 코인이에요.
      </P>
      <P>
        12월 7일 기준으로 전 세계에 <B>2,766억 달러</B>어치가 발행돼 있는데, <B>99% 이상</B>이 달러에 값을 맞춘 ‘달러 코인’이에요. 원화에 값을 맞춘 ‘원화 스테이블코인’(줄여서 원화 코인)은 아직 정부 허가를 받아 발행된 것이 없어요. 허가의 근거가 될 법이 만들어지는 중이기 때문이에요.
      </P>

      <Sub>요즘 뉴스에 자주 나오는 이유</Sub>
      <P>
        한국에는 원화 스테이블코인을 누가, 어떤 조건으로 발행할 수 있는지 정하는 법안이 국회에 올라와 있어요. 금융위원회가 11월에 공개한 안(이 글에서는 ‘정부안’)을 바탕으로 국회의원이 낸 법안이에요. 그런데 2026년 12월 17일, 이 법안이 2026년 안에는 심사를 받기 어려워졌다는 보도가 나왔어요. 국회 일정이 멈춰 다음 회의 날짜도 잡히지 않았어요.
      </P>
      <P>
        반면 미국은 시행일이 눈앞에 와 있어요. 달러 스테이블코인의 발행과 관리 규칙을 정한 법, ‘지니어스법(GENIUS Act)’이 <B>2027년 1월 18일</B>에 시행돼요. 이 글의 기준일인 2026년 12월 18일에서 정확히 <B>한 달 뒤</B>예요.
      </P>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Stat label="미국 · 지니어스법 시행" value="2027년 1월 18일" sub="은행 감독기관(OCC)이 10월 21일 세부 규칙(최종 규칙)을 내놨어요" />
        <Stat label="한국 · 정부안을 담은 법안" value="국회 심사 중" sub="12월 3일 공청회(전문가 의견을 듣는 자리) 뒤 다음 일정이 잡히지 않았어요" />
      </div>

      <div className="rounded-2xl bg-brand-dark px-5 py-5 text-on-primary">
        <p className="type-micro-cap text-on-primary/70">이 글의 질문</p>
        <p className="mt-1.5 type-heading-sm leading-snug [word-break:keep-all]">1코인 = 1원은 누가, 어떻게 유지할까요? 그리고 민간 회사가 발행하는 코인인데, 왜 금융공기업 여러 곳이 관여할까요?</p>
      </div>

      <Sub>금융공기업이 맡는 다섯 가지 역할</Sub>
      <P>
        민간 회사가 발행하는 코인이라면 금융공기업과는 상관없어 보여요. 그런데 코인이 발행되고, 쓰이고, 다시 돈으로 바뀌는 과정을 보면 익숙한 기관이 차례로 나와요. 누군가는 규칙을 만들어 감독하고, 누군가는 코인을 발행하는 회사(발행사)가 이용자에게서 받은 돈을 안전하게 보관하고, 누군가는 사고에 대비해야 하기 때문이에요.
      </P>
      <ol className="space-y-2">
        {FIVE.map((x, i) => (
          <li key={x.k} className="flex items-center gap-3 rounded-2xl bg-canvas px-4 py-3 shadow-level-1">
            <span className="inline-flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-full bg-ev-written-soft text-primary-text">
              <span className="tabular text-[10px] leading-3 font-bold">{i + 1}</span>
              <span className="type-caption leading-4 font-bold">{x.k}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block type-body-md font-bold text-ink [word-break:keep-all]">{x.who}</span>
              <span className="block type-caption text-ink-secondary [word-break:keep-all]">{x.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <P>
        위 목록에 낯선 말이 있어도 괜찮아요. 이 글은 먼저 스테이블코인이 무엇이고 언제 무너지는지 본 뒤, 한국의 법안과 쟁점을 살펴봐요. 그다음 7장에서 이 다섯 가지 역할로 돌아와 기관마다 지금 무엇을 하고 있는지 하나씩 확인하고, 마지막에 논술과 면접에서 쓸 수 있게 정리해요.
      </P>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. 뜻과 구조                                                          */
/* ------------------------------------------------------------------ */

/** 발행하고 상환하기 — 두 막대의 높이가 늘 같아요 */
function MintSim() {
  const [n, setN] = useState(3);
  const MAX = 8;
  const col = (label: string, sub: string, cls: string, unit: string) => (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <div className="flex h-44 w-full max-w-40 flex-col-reverse gap-1 rounded-xl bg-canvas-soft p-2">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className={cn("block h-[calc((100%-1.75rem)/8)] w-full shrink-0 rounded-md motion-safe:animate-[kk-fade-in_.25s_ease-out]", cls)} />
        ))}
      </div>
      <p className="mt-2 text-center type-body-md font-bold text-ink [word-break:keep-all]">{label}</p>
      <p className="text-center tabular type-caption text-ink-secondary">
        {n === 0 ? "0" : `${n}만`} {unit}
      </p>
      <p className="text-center type-caption text-ink-mute [word-break:keep-all]">{sub}</p>
    </div>
  );
  return (
    <div className="rounded-2xl bg-canvas px-4 py-4 shadow-level-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-body-md font-bold text-ink">코인을 발행하고 상환해 보기</p>
        <TryHint>눌러 보세요</TryHint>
      </div>
      <div className="mt-3 flex items-start gap-3" aria-live="polite">
        {col("발행된 코인", "이용자의 지갑", "bg-primary", "코인")}
        <span className="mt-18 shrink-0 rounded-full bg-brand-dark px-2.5 py-1 tabular type-caption font-bold text-on-primary">1 : 1</span>
        {col("쌓아 둔 준비자산", "예금과 국채", "bg-[#5cbd8c]", "원")}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" disabled={n >= MAX} onClick={() => setN((v) => Math.min(MAX, v + 1))} className={cn("inline-flex h-12 items-center justify-center gap-1.5 rounded-xl bg-brand-dark type-body-md font-semibold text-on-primary disabled:opacity-40", anim)}>
          <Plus className="h-4 w-4" strokeWidth={2.6} />1만 원 넣고 코인 받기
        </button>
        <button type="button" disabled={n <= 0} onClick={() => setN((v) => Math.max(0, v - 1))} className={cn("inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border-2 border-brand-dark/20 bg-canvas type-body-md font-semibold text-ink disabled:opacity-40", anim)}>
          <Minus className="h-4 w-4" strokeWidth={2.6} />1만 코인 주고 돈 받기
        </button>
      </div>
      <p className="mt-3 type-caption text-ink-mute [word-break:keep-all]">코인이 늘면 준비자산도 같이 늘고, 코인이 줄면 준비자산도 같이 줄어요. 두 막대의 높이가 같아야 1코인 = 1원이 유지돼요.</p>
    </div>
  );
}

function WhatChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            스테이블코인은 <B>1개 값을 1원(또는 1달러)에 고정</B>한 코인이에요. 법안에서는 ‘디지털지급토큰’이라고 불러요.
          </>,
          <>
            1원이 유지되는 것은 기술 덕분이 아니라 <B>따로 쌓아 둔 돈(준비자산)</B>이 있기 때문이에요.
          </>,
          <>
            준비자산 없이 자동 규칙(알고리즘)만으로 값을 유지하려던 코인도 있었는데, 결국 폭락했어요.
          </>,
        ]}
      />
      <Sub>비트코인으로 커피를 사기 어려운 이유</Sub>
      <Pic src="coffee" alt="카페에서 직원이 내민 코인 위로 들쭉날쭉한 가격 그래프가 떠 있고, 커피를 든 손님이 난처해하는 그림" caption="값이 오르내리는 코인은 받는 쪽도, 내는 쪽도 불안해요." />
      <P>
        비트코인 같은 코인(가상자산)은 은행을 거치지 않고 인터넷으로 주고받을 수 있게 만든 디지털 자산이에요. 값을 보장해 주는 곳이 없어서, 사려는 사람이 많으면 오르고 팔려는 사람이 많으면 떨어져요.
      </P>
      <P>
        비트코인으로 커피값을 받는 가게를 떠올려 보세요. 아침에 받은 코인이 저녁에는 값이 떨어져 있을 수 있어요. 손님도 어제 커피값으로 낸 코인이 오늘 크게 오르면 아까워요. 값이 하루에도 크게 변하면 돈처럼 쓰기 어려워요.
      </P>
      <P>
        그래서 값이 변하지 않도록 만든 코인이 스테이블코인이에요. 코인 한 개의 값을 달러나 원 같은 법정화폐(나라가 정한 돈) 하나에 고정해요. 11월 24일 금융위원회가 공개한 정부안도 같은 뜻으로 정의해요. 하나의 통화에 연동해 값을 안정적으로 유지하는 것이 목적이고, 주로 지급수단(물건값을 내거나 돈을 보내는 수단)으로 쓰는 디지털자산(법안에서 코인 같은 자산을 부르는 말)이라는 거예요. 법안에서 쓰는 이름은 <B>디지털지급토큰</B>이에요. ‘토큰’은 이 글에서는 코인과 같은 말로 봐도 돼요.
      </P>

      <Sub>만 원이 코인이 됐다가 다시 만 원이 되는 과정</Sub>
      <P>그럼 값은 어떻게 고정할까요? 1만 원을 넣었다고 생각하고 그 돈이 어떻게 움직이는지 따라가 봐요. 정부안과, 지금 쓰이는 스테이블코인의 일반적인 구조를 바탕으로 정리했어요.</P>
      <Pic src="exchange" alt="창구에서 손님이 지폐를 내고 원화 코인을 받고, 뒤에서는 직원이 받은 지폐를 금고에 넣는 그림" caption="돈을 내면 같은 값의 코인을 받고, 낸 돈은 따로 보관돼요." />
      <Path
        title="1만 원이 코인이 됐다가 돌아오기까지"
        steps={[
          { name: "돈을 넣어요", text: <>이용자가 발행사(코인을 발행하는 회사)에 1만 원을 보내요. 정부안은 받은 돈과 같은 값만큼만 코인을 내주게 해요.</> },
          {
            name: "코인을 발행해요",
            text: (
              <>
                발행사는 <W k="블록체인" />(여러 컴퓨터가 똑같이 나눠 갖는 거래 장부)에 1만 코인을 새로 만들어 이용자의 <W k="전자지갑" />(코인을 담는 디지털 지갑)으로 보내요.
              </>
            ),
          },
          {
            name: "받은 돈은 따로 보관해요",
            text: (
              <>
                받은 1만 원은 발행사가 마음대로 쓰지 못해요. 예금이나 국채(나라가 돈을 빌리며 써 주는 증서)처럼 금방 현금으로 바꿀 수 있는 자산으로 바꿔 은행 같은 관리기관에 맡겨요. 이 자산을 <W k="준비자산" />이라고 해요.
              </>
            ),
          },
          { name: "코인이 쓰여요", text: <>코인은 은행 영업시간과 상관없이 사람에게서 사람에게로, 나라에서 나라로 오가요. 그동안 준비자산은 그대로 보관돼 있어요.</> },
          {
            name: "다시 돈으로 바꿔요 (상환)",
            text: (
              <>
                누군가 코인을 가져와 돈으로 바꿔 달라고 하면(<W k="상환" /> 요청) 발행사는 미루지 않고 같은 값의 돈을 내줘요. 돌아온 코인은 보통 없애요.
              </>
            ),
          },
        ]}
      />
      <MintSim />
      <So>
        1코인이 1원인 까닭은 기술이 특별해서가 아니라, <B>언제든 1원으로 바꿔 줄 돈이 준비돼 있다</B>고 사람들이 믿기 때문이에요.
      </So>
      <Note title="백화점 상품권을 떠올리면 쉬워요">
        <p>돈을 내고 받아서 물건을 살 때 쓴다는 점이 상품권과 닮았어요. 다른 점은 두 가지예요. 스테이블코인은 정해진 가게가 아니라 블록체인으로 연결된 곳이면 어디로든 보낼 수 있고, 물건으로 바꾸지 않아도 돈으로 되돌려 달라고 할 수 있어요.</p>
        <p>그래서 정부가 상품권보다 훨씬 엄격하게 관리하려고 해요. 상품권보다는 돈에 가깝기 때문이에요.</p>
      </Note>

      <Sub>계좌이체가 있는데 왜 코인을 쓰려고 할까요</Sub>
      <P>
        지금도 계좌이체와 카드 결제는 편리해요. 하지만 나라 밖으로 돈을 보낼 때나 가게가 카드 결제 대금을 받을 때는 중간에 여러 금융회사를 거쳐서 시간과 수수료가 들어요. 스테이블코인은 지갑에서 지갑으로 바로 보낼 수 있고, 밤이나 휴일에도 쓸 수 있어요. 중간 단계가 줄어 더 빠르고 싸질 것이라는 기대가 있지만, 아직은 기대에 가까워요. 실제로 어디에 얼마나 쓰이는지는 3장에서 봐요.
      </P>

      <Sub>준비자산 없이 만든 스테이블코인도 있었어요</Sub>
      <P>
        모든 스테이블코인이 준비자산을 쌓는 방식을 쓰는 건 아니에요. 준비자산을 쌓는 대신 다른 코인과 맞바꿔 주는 자동 규칙(알고리즘)으로 값을 유지하려던 코인도 있었어요. 2022년에 폭락한 테라USD가 그랬어요. 무슨 일이 있었는지는 4장에서 자세히 다뤄요. 지금 미국의 법과 한국의 정부안은 모두 <M>코인 값만큼의 자산을 실제로 쌓아 두라</M>고 요구해요.
      </P>
      <Remember>스테이블코인이 1원으로 유지되는 건 기술 덕분이 아니라, 그만큼 쌓아 둔 준비자산 덕분이에요.</Remember>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. 시장과 돈벌이                                                       */
/* ------------------------------------------------------------------ */

function MarketChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            시장 규모는 <B>2,766억 달러</B>이고, 그 가운데 두 회사의 달러 코인이 <B>약 87%</B>를 차지해요.
          </>,
          <>
            가장 큰 쓰임새는 아직 <B>다른 코인을 사고파는 일</B>이에요. 물건값을 내는 결제에 쓰이는 비중은 아주 작아요.
          </>,
          <>
            발행사는 준비자산에서 나오는 <B>이자</B>로 돈을 벌어요. 그 이자를 코인을 가진 사람에게 나눠 주지는 않아요.
          </>,
        ]}
      />
      <Sub>전 세계 스테이블코인은 거의 전부 달러 코인이에요</Sub>
      <Pic src="dollar-pile" alt="달러 기호가 찍힌 코인이 산처럼 쌓여 있고, 옆의 빈 받침대 뒤에는 점선으로만 그린 코인 자리가 있는 그림" caption="달러 코인은 이미 많이 발행됐지만, 정부 허가를 받아 발행된 원화 코인은 아직 없어요." />
      <P>
        12월 7일 기준 전 세계 스테이블코인의 시가총액(발행된 코인을 모두 합친 값)은 <B>2,766억 달러</B>예요. 그중 테더라는 회사의 USDT가 <B>1,719억 달러</B>, 서클이라는 회사의 USDC가 <B>688억 달러</B>로, 둘을 합치면 전체의 약 87%예요. 둘 다 달러에 값을 맞춘 코인이에요.
      </P>
      <Bars
        title="스테이블코인 시가총액 (2026년 12월 7일)"
        max={1719}
        rows={[
          { k: "테더 (USDT)", v: 1719, show: "1,719억 달러", hi: true },
          { k: "서클 (USDC)", v: 688, show: "688억 달러", hi: true },
          { k: "나머지 모두", v: 359, show: "359억 달러" },
        ]}
        note="DefiLlama 집계를 인용한 보도 기준이에요. ‘나머지’는 전체에서 두 코인을 뺀 값이에요. 테더가 직접 공시한 발행액은 9월 말 약 1,835억 달러인데, 기준일이 달라 위 숫자와 그대로 비교할 수는 없어요."
      />
      <P>
        다만 계속 커지기만 한 시장은 아니에요. 5월 중순 가장 컸을 때보다 <B>약 370억 달러</B> 줄었고, 1년 전과 비교해도 <B>약 7%</B> 작아요. 미국과 영국에서 규칙이 잇따라 나왔지만, 시장 규모는 줄어든 한 해였어요.
      </P>

      <Sub>결제보다는 코인 거래에 더 많이 쓰여요</Sub>
      <P>
        그럼 이 많은 코인은 어디에 쓰일까요? 세계 중앙은행들의 은행으로 불리는 국제결제은행(BIS)은 지금까지 주된 쓰임새가 <B>가상자산 거래</B>라고 설명해요. 코인을 사고파는 거래소에서 비트코인을 판 돈을 은행 계좌로 옮기는 대신, 값이 안 변하는 달러 코인으로 바꿔 두는 식이에요. 자국 통화 가치가 불안한 신흥국에서는 달러 대신 모아 두는 저축 수단으로도 쓰여요.
      </P>
      <P>
        물건값을 내거나 돈을 보내는 실제 결제 규모는 아직 작아요. 컨설팅 회사 맥킨지와 데이터 분석 회사 아르테미스는 2025년 실제 결제 규모를 <B>약 3,900억 달러</B>로 추정했는데, 세계 전체 결제의 <B>약 0.02%</B>예요. 그마저도 대부분은 기업끼리 주고받은 돈이었어요. 이 금액은 한 해 동안 결제되는 돈을 추정한 것이라, 한 시점에 남아 있는 코인의 합계인 시가총액과 바로 견줄 수는 없어요.
      </P>

      <Sub>발행사는 이자로 돈을 벌어요</Sub>
      <P>
        여기서 궁금한 점이 하나 생겨요. 1달러를 받고 1달러짜리 코인을 내주면 발행사는 무엇으로 돈을 벌까요? 답은 준비자산에 있어요. 테더는 받은 돈의 상당 부분으로 미국 <W k="단기국채" />를 사요. 국채를 사면 미국 정부에 돈을 빌려주는 셈이라 이자를 받는데, 그 이자는 코인을 가진 사람이 아니라 <B>발행사</B>가 가져가요.
      </P>
      <Pic src="interest" alt="유리 금고에 채권 증서가 줄지어 있고, 거기서 나온 동전이 관을 타고 정장 차림 사람이 든 유리병으로 떨어지는 그림. 왼쪽에는 코인을 든 이용자가 서 있어요" caption="준비자산에서 나온 이자는 코인을 가진 사람이 아니라 발행사가 받아요." />
      <Path
        title="이자는 누구에게 갈까"
        steps={[
          { name: "이용자가 1달러를 맡겨요", text: <>이용자는 1달러짜리 코인을 받아요. 오래 갖고 있어도 발행사가 이자를 주지는 않아요.</> },
          { name: "발행사가 국채를 사요", text: <>발행사는 받은 1달러로 미국 단기국채 같은 안전한 자산을 사요.</> },
          { name: "이자는 발행사가 받아요", text: <>국채 이자에서 운영비를 뺀 나머지가 발행사의 이익이 돼요.</> },
        ]}
      />
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Stat label="테더가 직간접으로 가진 미국 단기국채" value="1,324억 달러" sub="2026년 9월 말 · 회사 공시" />
        <Stat label="테더의 3분기 순영업이익" value="15억 달러" sub="2026년 7~9월 석 달 동안 번 돈 · 회사 공시" />
      </div>
      <So>
        이용자는 이자 없이 돈을 맡기고, 발행사는 그 돈으로 이자를 벌어요. <B>코인 발행</B>이 돈이 되는 사업인 이유가 여기에 있어요. 6장에서 볼 ‘누가 발행할 수 있나’ 논쟁도 이 점을 알면 훨씬 쉽게 이해돼요.
      </So>
      <Note title="원화로 계산해 보면">
        <p>원화 코인이 1조 원어치 발행돼 있고, 준비자산이 1년에 2.5%의 이자를 번다고 가정해 봐요. 한 해 이자는 250억 원이에요. 이해를 돕는 가상의 계산이고, 실제 이익은 여기서 보관료·전산비·인건비를 빼야 해요.</p>
        <p>
          돈을 만들어 내는 쪽이 얻는 이익을 경제학에서는 <W k="시뇨리지" />라고 불러요. 면접에서 “은행과 핀테크(금융 서비스를 하는 기술기업)가 왜 발행에 뛰어드나요?”라는 질문에 이 한 단어로 답을 시작할 수 있어요.
        </p>
      </Note>

      <Sub>미국은 왜 반기고, 다른 나라는 왜 걱정할까요</Sub>
      <P>
        한국은행은 6월 금융안정보고서에서, 테더와 서클 같은 발행사가 가진 미국 단기국채가 <B>일본을 뺀 주요국 중앙은행의 보유 규모를 넘었다</B>고 짚었어요. 달러 코인이 많이 발행될수록 미국 국채를 사려는 수요도 커지는 셈이에요. 국채를 사려는 곳이 늘면 그 나라 정부는 돈을 빌리기가 쉬워져요. 미국 백악관도 지니어스법을 알리면서, 스테이블코인이 달러의 세계적 지위를 이어 가는 데 중요한 역할을 한다고 설명했어요.
      </P>
      <P>
        달러를 쓰지 않는 나라들의 고민은 달라요. BIS는 자국 통화 대신 달러 코인을 쓰는 사람이 늘면, 특히 신흥국에서 환율과 통화정책(중앙은행이 금리를 올리고 내려 돈의 양과 물가를 조절하는 일)이 흔들릴 수 있다고 경고했어요. 자기 나라 돈을 쓰는 사람이 줄면, 중앙은행이 금리를 바꿔도 효과가 줄어들어요. 이렇게 자국 통화 대신 외국 돈을 쓰는 현상을 ‘통화 대체’라고 해요.
      </P>
      <P>
        한국에서도 의견이 갈려요. 원화 코인을 서둘러 만들어야 <B>통화 주권</B>(자기 나라 돈을 스스로 관리하는 힘)을 지킬 수 있다는 쪽이 있고, 한국은행은 2025년 10월 보고서에서 지금 만들지 않으면 통화 주권을 잃는다는 주장은 지나친 마케팅이라고 반박했어요.
      </P>
      <Remember>달러 코인이 시장을 거의 다 차지했고, 발행사는 준비자산에서 나오는 이자로 돈을 벌어요.</Remember>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 4. 위험                                                               */
/* ------------------------------------------------------------------ */

const DISCOUNTS = [
  { v: 0, label: "안 깎임" },
  { v: 2, label: "2%" },
  { v: 5, label: "5%" },
  { v: 10, label: "10%" },
];

/** 코인런 계산기 — 100원어치 발행, 준비자산도 100원에서 출발 */
function RunSim() {
  const [cash, setCash] = useState(20);
  const [redeem, setRedeem] = useState(50);
  const [cut, setCut] = useState(5);
  const bonds = 100 - cash;
  const need = Math.max(0, redeem - cash);
  const sold = need / (1 - cut / 100);
  const broke = sold > bonds + 1e-9;
  const left = Math.max(0, bonds + Math.max(0, cash - redeem) - sold);
  const rest = 100 - redeem;
  const each = left / rest;
  const raised = cash + bonds * (1 - cut / 100);
  return (
    <div className="rounded-2xl bg-canvas px-4 py-4 shadow-level-1 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-body-md font-bold text-ink">코인런 계산기</p>
        <TryHint>막대를 밀어 보세요</TryHint>
      </div>
      <p className="mt-1.5 type-caption text-ink-mute [word-break:keep-all]">코인 100개(100원어치)를 발행하고 준비자산도 100원을 쌓아 둔 발행사예요. 이해를 돕는 가상의 계산이에요.</p>
      <ol className="mt-2.5 space-y-1 rounded-xl bg-canvas-soft px-3.5 py-2.5 type-caption text-ink-secondary [word-break:keep-all]">
        <li>① 맨 아래 ‘깎이는 비율’을 ‘안 깎임’으로 두면, 코인을 몇 개 바꿔 달라고 해도 결과는 1.00원이에요.</li>
        <li>② ‘5%’로 바꾸고 가운데 ‘바꿔 달라는 코인’을 늘려 보세요. 결과가 1원 아래로 내려가요.</li>
        <li>③ 맨 위 ‘예금’을 늘리면 다시 1.00원에 가까워져요.</li>
      </ol>
      <div className="mt-4 space-y-4">
        <label className="block">
          <span className="flex items-baseline justify-between gap-2 type-body-md text-ink">
            <span className="[word-break:keep-all]">준비자산 중 바로 꺼낼 수 있는 예금</span>
            <b className="tabular shrink-0">{cash}원</b>
          </span>
          <input type="range" min={0} max={100} step={5} value={cash} onChange={(e) => setCash(Number(e.target.value))} aria-label="바로 꺼낼 수 있는 예금" className="mt-1.5 h-8 w-full accent-[#533afd]" />
          <span className="block type-caption text-ink-mute">나머지 {bonds}원은 국채예요</span>
        </label>
        <label className="block">
          <span className="flex items-baseline justify-between gap-2 type-body-md text-ink">
            <span className="[word-break:keep-all]">한꺼번에 돈으로 바꿔 달라는 코인</span>
            <b className="tabular shrink-0">{redeem}개</b>
          </span>
          <input type="range" min={0} max={95} step={5} value={redeem} onChange={(e) => setRedeem(Number(e.target.value))} aria-label="한꺼번에 바꿔 달라는 코인" className="mt-1.5 h-8 w-full accent-[#533afd]" />
        </label>
        <div>
          <p className="type-body-md text-ink [word-break:keep-all]">국채를 급하게 팔 때 깎이는 비율</p>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5">
            {DISCOUNTS.map((d) => (
              <button key={d.v} type="button" aria-pressed={cut === d.v} onClick={() => setCut(d.v)} className={cn("h-10 rounded-lg border-2 tabular type-body-md font-semibold", anim, cut === d.v ? "border-brand-dark bg-brand-dark text-on-primary" : "border-hairline bg-canvas text-ink hover:border-brand-dark/40")}>
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className={cn("mt-4 rounded-xl px-4 py-3.5", broke || each < 0.9995 ? "bg-[#fdeef3]" : "bg-[#eaf7ef]")} aria-live="polite">
        {broke ? (
          <>
            <p className="type-caption font-bold text-[#a8325a]">1원씩 돌려주지 못해요</p>
            <p className="mt-0.5 type-body-md text-ink [word-break:keep-all]">
              예금에 국채 판 돈을 더해도 <b className="tabular">{raised.toFixed(1)}원</b>뿐이라, 먼저 요청한 {redeem}개도 다 바꿔 줄 수 없어요. 남은 {rest}개는 바꿔 줄 돈이 전혀 없어요.
            </p>
          </>
        ) : (
          <>
            <p className={cn("type-caption font-bold", each < 0.9995 ? "text-[#a8325a]" : "text-[#1d6e43]")}>아직 바꾸지 않은 코인 1개로 돌려받을 수 있는 돈</p>
            <p className="tabular text-[30px] leading-tight font-extrabold tracking-[-0.02em] text-ink">{each.toFixed(2)}원</p>
            <p className="mt-0.5 type-body-md text-ink-secondary [word-break:keep-all]">
              {need === 0
                ? "예금만으로 다 내줄 수 있어서 국채를 팔지 않았어요. 남은 사람의 몫도 그대로예요."
                : cut === 0
                  ? "국채를 제값에 팔 수 있다면 상환 요청이 몰려도 모두 1원씩 돌려줄 수 있어요."
                  : `${need}원을 마련하려고 국채 ${sold.toFixed(1)}원어치를 싸게 팔았어요. 먼저 바꾼 사람은 1원씩 다 받고, ${each < 0.005 ? `남은 ${rest}개는 바꿔 줄 돈이 전혀 없어요.` : "손해는 남은 사람이 떠안아요."}`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

const SEVEN: { t: string; items: { k: string; v: ReactNode }[] }[] = [
  {
    t: "이용자가 손해를 볼 수 있는 위험",
    items: [
      { k: "가치가 벗어남 (디페깅)", v: <>1코인 = 1원이 깨지는 일이에요. 한국은행은 유통 규모가 작고 달러가 아닌 통화에 값을 맞춘 코인일수록 더 취약하다고 봤어요.</> },
      { k: "디지털 뱅크런", v: <>앞에서 본 코인런이에요. 준비자산을 모두 안전자산으로 채워도 상환 요청이 한꺼번에 몰릴 수 있고, 디지털에서는 신뢰가 무너지는 속도가 더 빨라요.</> },
      { k: "소비자 보호의 빈틈", v: <>발행사가 돈을 못 돌려줘도 예금자보호를 받지 못해요.</> },
    ],
  },
  {
    t: "통화·금융 질서를 흔들 수 있는 위험",
    items: [
      {
        k: "금산분리 훼손",
        v: (
          <>
            IT기업이 코인을 발행하면 돈을 발행하고 결제까지 함께 맡게 돼 사실상 은행 일의 일부를 하는 셈이라, <W k="금산분리" /> 원칙과 충돌해요.
          </>
        ),
      },
      { k: "통화정책 약화", v: <>중앙은행이 조절할 수 없는 민간 발행 돈이 늘면 금리 정책의 효과가 약해질 수 있어요.</> },
      { k: "은행의 중개 기능 위축", v: <>예금이 코인으로 빠져나가면 은행이 빌려줄 돈이 줄고, 대출받기가 어려워질 수 있어요.</> },
    ],
  },
  {
    t: "외환 규제를 피해 갈 수 있는 위험",
    items: [{ k: "외환·자본 규제 우회", v: <>지금은 나라 밖으로 돈을 보낼 때 은행을 거치기 때문에 정부가 흐름을 확인할 수 있어요. 원화 코인을 개인 지갑으로 옮겨 달러 코인으로 바꾸면, 나라 밖으로 나가는 돈을 확인하기 어려워져요.</> }],
  },
];

function RiskChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            테라USD는 <B>코인 값만큼 쌓아 둔 돈이 없어서</B> 무너졌고, USDC는 <B>돈을 맡긴 은행이 파산해서</B> 흔들렸어요.
          </>,
          <>
            준비자산이 100%여도 <B>급하게 팔면 손해</B>가 나고, 그 손해는 늦게 온 사람이 떠안아요.
          </>,
          <>
            한국은행은 위험을 <B>일곱 가지</B>로 정리했어요. 논술에서 ‘반대 논거’로 쓰기 좋아요.
          </>,
        ]}
      />
      <Sub>사례 1 · 테라USD — 준비자산이 없었어요</Sub>
      <Pic src="empty-vault" alt="문이 열린 금고 안이 텅 비어 거미줄만 있고, 그 앞에서 세 사람이 놀라는 그림. 바닥에는 깨진 코인이 떨어져 있어요" caption="돈으로 바꿔 달라는 사람이 몰렸을 때 내줄 자산이 없었어요." />
      <P>
        테라USD(아래에서는 ‘테라’)는 1개에 1달러를 약속한 코인이었어요. 그런데 달러를 쌓아 두는 대신 ‘루나’라는 다른 코인과 맞바꿔 주는 규칙으로 값을 유지하려 했어요. 테라 1개를 언제든 1달러어치 루나로 바꿔 주는 규칙이에요.
      </P>
      <P>
        스테이블코인은 발행사에서 돈으로 바꿀 수도 있지만, 거래소에서 다른 사람에게 팔 수도 있어요. 그래서 팔려는 사람이 몰리면 거래소에서 거래되는 값은 1달러 아래로 내려갈 수 있어요. 테라가 1달러보다 싸지면, 싼값에 사서 1달러어치 루나로 바꾸기만 해도 이득이에요. 그러니 테라를 사려는 사람이 생겨요. 루나로 바꿔 준 테라는 없애서 테라의 수도 줄여요. 사려는 사람은 늘고 수는 줄어드니, 값이 다시 1달러로 돌아온다는 계산이었어요.
      </P>
      <P>
        이 규칙은 루나가 값을 유지할 때만 통해요. 그런데 2022년 5월, 테라를 팔려는 사람이 한꺼번에 몰렸어요. 테라를 바꿔 주느라 루나가 대량으로 새로 발행됐고, 루나가 너무 많아지자 루나 값이 폭락했어요. 그러자 테라 값을 받쳐 줄 수단도 사라졌어요. 테라를 지원하던 재단은 갖고 있던 비트코인을 거의 다 팔아 막아 보려 했지만 소용이 없었어요. 두 코인이 함께 폭락하며 <B>약 400억 달러</B>로 추정되는 돈이 사라졌어요. 개발사를 세운 권도형은 2025년 12월 미국 법원에서 사기 혐의로 <B>징역 15년</B>을 선고받았어요.
      </P>
      <So>값을 유지하는 규칙만으로는 부족해요. 모두가 동시에 돈으로 바꿔 달라고 해도 내줄 자산이 있어야 해요.</So>

      <Sub>사례 2 · USDC — 준비자산은 있었는데, 맡긴 은행이 파산했어요</Sub>
      <Pic src="bank-closed" alt="셔터가 내려가고 자물쇠가 채워진 은행 앞에서, 달러 코인을 든 사람들이 걱정스럽게 서 있는 그림" caption="준비자산의 일부를 맡겨 둔 은행이 문을 닫았어요." />
      <P>
        서클의 USDC는 달랐어요. 준비자산을 제대로 쌓아 둔 코인이었어요. 그런데 2023년 3월 미국 실리콘밸리은행(SVB)이 파산했고, 준비자산의 <B>약 8%인 33억 달러</B>가 그 은행에 예치돼 있었어요. 이 돈을 못 찾을 수도 있다는 걱정이 퍼졌어요.
      </P>
      <P>
        이 소식은 금요일 밤에 알려졌고, 주말 동안에는 발행사에서 직접 돈으로 바꿀 수 없었어요. 상환은 은행이 문을 연 월요일에야 다시 시작됐어요. 그때까지 기다리기 불안했던 사람들이 주말 동안 거래소에서 서둘러 팔자, USDC의 시장 가격은 한때 <B>0.88달러</B> 안팎(미국 중앙은행인 연준의 자료로는 0.86달러)까지 떨어졌어요. 이렇게 값이 1달러에서 벗어나는 일을 <W k="디페깅" />이라고 해요. 미국 정부가 예금을 전부 보호하겠다고 발표한 뒤에야 1달러 근처로 돌아왔어요.
      </P>
      <P>
        테라와 USDC는 흔들린 까닭이 달라요. 하나는 코인 값만큼의 자산이 애초에 없었고, 다른 하나는 자산이 <M>‘어디에’ 있느냐</M>가 문제였어요. 그래서 법안은 준비자산을 얼마나 쌓는지뿐 아니라 누가 맡아 관리하는지까지 정하려고 해요.
      </P>

      <Sub>100%를 쌓아도 흔들릴 수 있는 이유</Sub>
      <Pic src="coin-run" alt="코인을 든 사람들이 창구 앞에 길게 줄을 선 그림. 창구 직원은 당황한 얼굴이에요" caption="한꺼번에 몰려오면, 뒤에 선 사람일수록 불리해져요." />
      <P>
        준비자산이 100%면 안전할까요? 평소에는 그래요. 문제는 많은 사람이 한꺼번에 돈으로 바꿔 달라고 할 때예요. 이런 일을 <W k="코인런" />이라고 불러요. 은행이 위험하다는 소문에 예금을 찾으러 몰려가는 ‘뱅크런’과 같은 현상이에요. 이때 발행사는 준비자산을 현금으로 바꿔 내줘야 해요. 준비자산 가운데 은행 예금은 바로 꺼낼 수 있지만, 국채는 시장에 팔아야 현금이 돼요. 그런데 한꺼번에 많이 내놓으면 사 줄 곳을 찾기 어려워 값을 낮춰야 해요. 아래 계산기로 직접 확인해 보세요.
      </P>
      <RunSim />
      <P>
        숫자를 바꿔 보면, 먼저 바꾼 사람은 1원을 다 받고 손해는 늦게 온 사람에게 몰린다는 걸 알 수 있어요. 그래서 조금만 불안해도 서둘러 바꾸는 게 유리해지고, 이런 심리가 코인런을 더 키워요. 은행에는 이런 불안을 가라앉히는 예금보험(은행이 망해도 정해진 한도까지 예금을 대신 돌려주는 제도)이 있는데, 스테이블코인에는 없어요.
      </P>
      <P>
        충격은 코인 시장에서 끝나지 않고 국채시장으로도 번져요. 발행사가 국채를 한꺼번에 팔면 국채 값이 떨어져요. 국채 값이 떨어진다는 것은 국채 금리가 오른다는 것과 같은 말이에요. 만기(빌려준 돈을 돌려받기로 한 날)에 받을 돈은 그대로인데 더 싸게 살 수 있으니, 그만큼 수익률(금리)이 높아지기 때문이에요. 반대로 코인이 새로 발행될 때는 발행사가 그 돈으로 국채를 사니, 국채 값이 오르고 금리는 내려요. 한국은행이 인용한 BIS 분석에 따르면, 코인을 돈으로 바꿔 줄 때 금리가 오르는 폭은 코인을 발행할 때 금리가 내리는 폭의 <B>2~3배</B>예요. 돈이 들어올 때보다 빠져나갈 때 시장이 더 크게 흔들린다는 뜻이에요.
      </P>

      <Sub>한국은행이 꼽은 일곱 가지 위험</Sub>
      <P>한국은행은 2025년 10월 원화 스테이블코인의 쟁점을 정리한 보고서를 냈어요. 위험을 일곱 가지로 꼽았는데, 성격이 비슷한 것끼리 묶으면 세 묶음이 돼요. 첫 묶음의 세 가지는 코인을 가진 사람이 직접 손해를 볼 수 있는 위험이고, 나머지 두 묶음의 네 가지는 나라 경제 전체에 미치는 영향이에요.</P>
      <div className="space-y-2.5">
        {SEVEN.map((g) => (
          <div key={g.t} className="rounded-2xl bg-canvas px-5 py-4 shadow-level-1">
            <p className="type-heading-sm text-ink [word-break:keep-all]">{g.t}</p>
            <dl className="mt-2.5 space-y-2.5">
              {g.items.map((x) => (
                <div key={x.k}>
                  <dt className="type-body-md font-bold text-primary-text">{x.k}</dt>
                  <dd className="mt-0.5 type-body-md leading-relaxed text-ink-secondary ko-justify">{x.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p className="type-caption text-ink-mute [word-break:keep-all]">위험 이름은 한국은행 보고서를 따랐고, 세 묶음으로 나눈 것은 금콩의 분류예요.</p>
      <Remember>얼마를 쌓았는지, 어디에 맡겼는지, 얼마나 빨리 현금이 되는지. 세 가지를 모두 갖춰야 1코인 = 1원이 유지돼요.</Remember>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 5. 세 가지 디지털 돈                                                    */
/* ------------------------------------------------------------------ */

const THREE: { name: string; tone: string; head: string; rows: [string, ReactNode][] }[] = [
  {
    name: "스테이블코인",
    tone: "bg-[#efeaff] text-[#3d28c4]",
    head: "민간 회사가 발행하는 코인",
    rows: [
      ["발행하는 곳", <>민간 발행사 (정부안은 처음에는 은행들이 지분 절반 넘게 가진 <W k="컨소시엄" />부터 허용)</>],
      ["돌려줄 책임", <>발행사</>],
      ["값을 뒷받침하는 것", <>발행한 코인 값의 100% 이상인 준비자산</>],
      ["예금자보호", <>없음. 지금 정부안에도 들어 있지 않아요</>],
      ["쓰이는 곳", <>누구나 참여할 수 있는 블록체인</>],
      ["한국의 현재 상황", <>법안이 국회에서 심사를 기다리고 있어요</>],
    ],
  },
  {
    name: "예금토큰",
    tone: "bg-[#e3f5ea] text-[#1d6e43]",
    head: "은행 예금을 디지털로 옮긴 것",
    rows: [
      ["발행하는 곳", <>은행</>],
      ["돌려줄 책임", <>예금을 받은 은행</>],
      ["값을 뒷받침하는 것", <>은행에 넣어 둔 내 예금</>],
      ["예금자보호", <>적용하는 방향으로 협의 중 (2025년 시험 때는 특례로 적용)</>],
      ["쓰이는 곳", <>한국은행과 은행이 함께 만든 전용 시스템</>],
      ["한국의 현재 상황", <>프로젝트 한강 2단계를 진행하고 있어요</>],
    ],
  },
  {
    name: "기관용 CBDC",
    tone: "bg-[#ffe6cc] text-[#9a4a0b]",
    head: "한국은행이 발행하는 디지털 화폐",
    rows: [
      ["발행하는 곳", <>한국은행</>],
      ["돌려줄 책임", <>한국은행</>],
      ["값을 뒷받침하는 것", <>중앙은행이 직접 발행한 돈</>],
      ["예금자보호", <>해당 없음 (국민이 직접 쓰지 않아요)</>],
      ["쓰이는 곳", <>은행과 은행 사이의 정산</>],
      ["한국의 현재 상황", <>프로젝트 한강에서 은행끼리 정산할 때 써요</>],
    ],
  },
];

function ThreeChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            셋을 구분하는 기준은 하나예요. <B>돈을 돌려줄 책임이 누구에게 있느냐</B>예요.
          </>,
          <>
            한국은행은 온 국민이 쓰는 CBDC는 <B>추진하지 않고</B>, 은행의 <B>예금토큰</B>을 시험하고 있어요.
          </>,
          <>
            정부와 서울시는 예금토큰을 <B>정부 예산 집행</B>과 <B>지역상품권 정산</B>에도 써 보려 해요.
          </>,
        ]}
      />
      <Pic src="three" alt="세 사람이 서로 다른 건물 앞에서 색이 다른 코인을 하나씩 들고 있는 그림. 왼쪽은 일반 회사, 가운데는 은행 창구, 오른쪽은 기둥이 있는 중앙은행 건물이에요" caption="발행하는 곳이 회사인지, 은행인지, 중앙은행인지에 따라 세 가지로 나뉘어요." />
      <P>
        뉴스에는 스테이블코인, 예금토큰, CBDC가 함께 나와요. 셋 다 ‘디지털 돈’이라고 불려서 비슷해 보이지만 구조는 전혀 달라요. “돈으로 바꿔 주세요”라고 요구할 상대가 다르기 때문이에요. 먼저 뜻부터 짚어요.
      </P>
      <P>
        <W k="예금토큰" />은 은행에 넣어 둔 내 예금을 블록체인에서 쓸 수 있게 바꾼 것이에요. <W k="CBDC" />는 중앙은행 디지털화폐(Central Bank Digital Currency)의 줄임말로, 한국은행 같은 중앙은행이 직접 발행하는 디지털 돈이에요. CBDC에는 온 국민이 쓰는 ‘범용’과 은행끼리만 쓰는 ‘기관용’이 있는데, 한국은 기관용만 시험하고 있어서 아래 표에는 기관용을 넣었어요.
      </P>
      <div className="grid gap-3 md:grid-cols-3">
        {THREE.map((x) => (
          <section key={x.name} className="overflow-hidden rounded-2xl bg-canvas shadow-level-1">
            <div className={cn("px-4 py-3", x.tone)}>
              <h3 className="type-heading-sm">{x.name}</h3>
              <p className="type-caption font-semibold opacity-85 [word-break:keep-all]">{x.head}</p>
            </div>
            <dl className="divide-y divide-hairline px-4">
              {x.rows.map(([k, v]) => (
                <div key={k} className="py-2">
                  <dt className="type-caption text-ink-mute">{k}</dt>
                  <dd className="type-body-md text-ink [word-break:keep-all]">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <Sub>프로젝트 한강 — 한국은행의 선택</Sub>
      <P>
        신현송 한국은행 총재는 10월 12일 국정감사에서 온 국민이 쓰는 범용 CBDC는 2023년 이후 검토하지 않았고 앞으로도 추진하지 않겠다고 분명히 밝혔어요. 중앙은행이 개인의 거래를 들여다보는 것 아니냐는 걱정에 대한 답이었어요.
      </P>
      <P>
        대신 한국은행이 추진하는 것이 <B>프로젝트 한강</B>이에요. 지금도 A은행에서 B은행으로 돈을 보내면, 두 은행은 한국은행에 맡겨 둔 돈(<W k="지급준비금" />)으로 서로 주고받을 금액을 맞춰요. 이것을 ‘정산’이라고 해요. 프로젝트 한강은 이 구조를 그대로 블록체인으로 옮겨 보는 시험이에요. 이용자는 은행에서 예금토큰을 받아 쓰고, 은행과 은행 사이의 정산에는 한국은행이 발행한 기관용 CBDC를 써요. 개인의 거래 장부는 지금처럼 은행이 관리해요.
      </P>
      <Pic src="token-pay" alt="편의점 계산대에서 손님이 휴대폰을 결제 단말기에 대고, 점원이 엄지를 들어 보이는 그림. 휴대폰 화면에는 은행 표시가 떠 있어요" caption="예금토큰을 쓰면 은행 예금을 전자지갑에 담아 가게에서 결제할 수 있어요." />
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Stat label="1단계 · 2025년 4~6월" value="전자지갑 8만 1,000개" sub="은행 7곳 · 예금 약 16억 4,000만 원을 토큰으로 · 거래 11만 4,880건" />
        <Stat label="2단계 · 진행 중" value="참여 최대 50만 명" sub="은행 9곳 · 2026년 12월 임직원 시험 예정, 일반인 시험은 2027년 상반기 목표" />
      </div>
      <P>
        2단계의 일반인 시험은 원래 2026년 하반기에 시작하려 했어요. 금융권 해킹 사고가 잇따르자 보안을 더 점검하느라 2027년 상반기로 미뤄졌어요.
      </P>

      <Sub>정부 지원금에 사용 조건을 붙일 수 있어요</Sub>
      <P>
        예금토큰의 장점은 ‘조건’을 붙일 수 있다는 점이에요. <W k="스마트계약" />(조건이 맞으면 자동으로 실행되는 프로그램)으로 어디에, 언제 쓸 수 있는지 미리 정해 두면, 조건에 맞지 않는 결제는 아예 되지 않아요. 보조금이 엉뚱한 곳에 쓰인 뒤에 되찾는 대신, 처음부터 정해진 곳에만 쓰이게 하는 거예요.
      </P>
      <ul className="space-y-2">
        {[
          { k: "전기차 충전기 보조금", v: "정부는 300억 원 규모의 중속 충전시설 보조금을 예금토큰으로 주는 시범사업을 7월부터 추진하고 있어요. 2030년까지 국고금(나라 살림에 쓰는 돈) 집행의 4분의 1을 디지털화폐로 바꾸는 것이 목표예요." },
          { k: "서울시 지역사랑상품권", v: "서울시는 2026년 12월 7일 한국은행과 협약을 맺고, 지역사랑상품권 결제 대금을 예금토큰으로 정산하는 시험을 하기로 했어요. 2027년 6~12월 일부 가맹점에서, 손님이 결제한 다음 날이면 가게에 돈이 들어가게 해 보는 거예요. 지금은 가게가 돈을 받기까지 국내 결제수단은 2일, 해외 결제수단은 4일 걸려요." },
        ].map((x) => (
          <li key={x.k} className="rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
            <p className="type-body-md font-bold text-ink">{x.k}</p>
            <p className="mt-1 type-body-md leading-relaxed text-ink-secondary ko-justify">{x.v}</p>
          </li>
        ))}
      </ul>

      <Sub>스테이블코인과 예금토큰, 하나만 골라야 할까요</Sub>
      <P>
        BIS는 2026년 6월 보고서에서 스테이블코인이 화폐의 기본 조건을 채우지 못한다고 평가했어요. 대표적인 것이 <W k="화폐의 단일성" />이에요. 어느 은행의 1만 원이든 똑같은 1만 원이지만, 코인은 어느 발행사 것이냐에 따라 시장에서 값이 달라질 수 있다는 거예요. 대안으로는 중앙은행의 돈과 은행 예금을 토큰으로 만들어 하나의 장부에서 함께 거래하는 방식을 제시했어요. 은행 예금을 토큰으로 바꾸고 중앙은행이 정산을 맡는 프로젝트 한강과 비슷한 구상이에요.
      </P>
      <P>
        그렇다고 한국은행이 스테이블코인을 막자는 건 아니에요. 신 총재는 민간이 원화 스테이블코인을 발행하는 데 <B>찬성한다</B>고 했고, 다만 돈이 발행되고 쓰이는 전체 질서(통화 질서)에 대해서는 한국은행도 의견을 내겠다고 했어요. <M>예금토큰은 은행이, 스테이블코인은 은행이 주도하는 컨소시엄이</M> 발행하는 구상이에요. 컨소시엄은 여러 회사가 함께 돈을 내 한 사업을 하려고 만든 모임을 말해요.
      </P>
      <Remember>스테이블코인은 발행사가, 예금토큰은 은행이, CBDC는 중앙은행이 책임져요.</Remember>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 6. 한국의 법안                                                         */
/* ------------------------------------------------------------------ */

const TIMELINE = [
  { when: "11월 24일", text: "금융위원회가 정부안을 공개했어요. 법안 이름은 ‘디지털자산업의 혁신과 이용자 보호에 관한 법률’이에요." },
  { when: "11월 26일", text: "국회 정무위원장이 정부안을 반영한 법안을 대표발의했어요. 국회에 정식으로 냈다는 뜻이에요." },
  { when: "12월 3일", text: "국회 정무위원회가 관련 법안 13건을 놓고 공청회를 열었어요. 정무위원회는 금융위원회가 맡은 분야의 법안을 심사하는 국회 위원회예요." },
  { when: "12월 8일", text: "법안을 가장 먼저 자세히 심사하는 소위원회가 열렸지만, 안건 40건에 이 법안은 포함되지 않았어요." },
  { when: "12월 17일", text: "국회 일정이 멈추면서 2026년 안의 심사가 사실상 어려워졌다는 보도가 나왔어요." },
];

const RULES = [
  {
    k: "금융위원회의 인가",
    v: (
      <>
        아무나 발행할 수 없어요. 자기자본(빚이 아닌 회사 자기 돈) <B>50억 원 이상</B> 등을 갖춰 <W k="인가" />(정부의 영업 허가)를 받아야 해요.
      </>
    ),
  },
  {
    k: "100% 이상의 준비자산",
    v: (
      <>
        발행사는 <W k="발행잔액" />(발행돼 시중에 남아 있는 코인)의 <B>100% 이상</B>에 해당하는 준비자산을 은행 같은 관리기관에 맡겨야 해요. 예금이나 국채처럼 금방 현금이 되는 자산으로 보유해야 해요.
      </>
    ),
  },
  {
    k: "즉시 상환",
    v: (
      <>
        코인을 가져오면 지체 없이 같은 값의 돈으로 바꿔 줘요. 발행사가 망해도 준비자산은 다른 채권자가 가져가지 못하게 따로 떼어 두어(<W k="도산절연" />), 코인을 가진 사람에게 먼저 돌아가요.
      </>
    ),
  },
  { k: "이자 금지", v: <>발행사는 코인을 가진 사람에게 이자를 줄 수 없어요. 코인이 예금처럼 쓰이는 일을 막는 효과가 있어요.</> },
  {
    k: "규모가 크면 더 엄격하게",
    v: (
      <>
        발행잔액이 <B>1조 원 이상</B>인 코인 가운데 영향이 큰 것은 ‘중요’ 코인으로 지정할 수 있어요. 그러면 자기자본을 더 쌓아야 하고, 한국은행이 자료 제출과 공동검사를 요구할 수 있어요.
      </>
    ),
  },
];

/** 은행 4곳 60% · 핀테크 30% · 기타 10% (금융위가 든 예시) */
function ShareBar() {
  return (
    <div className="rounded-2xl bg-canvas px-4 py-4 shadow-level-1">
      <p className="type-body-md font-bold text-ink [word-break:keep-all]">금융위원회가 든 컨소시엄 예시</p>
      <div className="mt-3 flex h-14 gap-0.5 overflow-hidden rounded-xl" role="img" aria-label="은행 네 곳이 15%씩 60%, 핀테크 한 곳이 30%, 다른 기업이 10%를 갖는 지분 막대">
        {["은행", "은행", "은행", "은행"].map((x, i) => (
          <span key={i} className="flex w-[15%] flex-col items-center justify-center bg-primary text-on-primary">
            <span className="text-[11px] leading-4 font-semibold">{x}</span>
            <span className="tabular type-caption leading-4 font-bold">15%</span>
          </span>
        ))}
        <span className="flex w-[30%] flex-col items-center justify-center bg-[#ea2261] text-on-primary">
          <span className="text-[11px] leading-4 font-semibold">핀테크</span>
          <span className="tabular type-caption leading-4 font-bold">30%</span>
        </span>
        <span className="flex w-[10%] flex-col items-center justify-center bg-[#d8dfea] text-ink">
          <span className="text-[11px] leading-4 font-semibold">기타</span>
          <span className="tabular type-caption leading-4 font-bold">10%</span>
        </span>
      </div>
      <p className="mt-2.5 type-body-md leading-relaxed text-ink-secondary ko-justify">
        은행을 모두 합치면 60%로 과반이지만, 회사별로 보면 30%를 가진 핀테크가 <B>가장 큰 주주</B>예요. 안정성은 은행에서, 혁신은 기술기업에서 얻으려는 구조예요.
      </p>
    </div>
  );
}

function LawChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            정부안은 나왔지만 <B>아직 법이 아니에요</B>. 답안에는 ‘정부안’, ‘발의안’이라고 써야 해요.
          </>,
          <>
            핵심은 다섯 가지예요. <B>인가 · 100% 준비자산 · 즉시 상환 · 이자 금지 · 1조 원 이상은 더 엄격하게.</B>
          </>,
          <>
            의견이 가장 크게 갈리는 쟁점은 <B>은행이 지분 과반을 가져야 하느냐</B>예요.
          </>,
        ]}
      />
      <Pic src="assembly" alt="돔 지붕 건물 앞에 놓인 탁자에서 네 사람이 커다란 원화 코인을 돋보기로 살펴보며 이야기하는 그림" caption="원화 코인을 누가, 어떤 조건으로 발행할지 정하는 법안이 국회에서 심사를 기다리고 있어요." />
      <Sub>법안 공개 뒤 한 달 동안 있었던 일</Sub>
      <P>
        법안이 법이 되려면 국회에 낸 뒤(발의) 담당 위원회로 넘어가, 소위원회 심사 → 위원회 전체회의 의결 → 법제사법위원회 → 본회의를 차례로 통과해야 해요. 이 법안은 위원회에서 공청회까지 열었지만, 그다음인 소위원회 심사는 아직 시작하지 못했어요. 금융위원회가 만든 안이 ‘정부안’이고, 국회에 올라와 있는 것은 이를 반영해 국회의원이 낸 법안(발의안)이에요. 내용이 정부안을 따르기 때문에 이 글에서는 ‘정부안’이라고 불러요.
      </P>
      <ol className="space-y-0 rounded-2xl bg-canvas px-5 py-5 shadow-level-1">
        {TIMELINE.map((x, i) => (
          <li key={x.when} className="flex gap-3">
            <span className="flex w-3 shrink-0 flex-col items-center" aria-hidden>
              <span className={cn("mt-1.5 h-3 w-3 shrink-0 rounded-full", i === TIMELINE.length - 1 ? "bg-ruby" : "bg-primary")} />
              {i < TIMELINE.length - 1 && <span className="w-0.5 flex-1 bg-primary/25" />}
            </span>
            <div className={cn("min-w-0 flex-1", i < TIMELINE.length - 1 && "pb-4")}>
              <p className="tabular type-caption font-bold text-primary-text">{x.when}</p>
              <p className="type-body-md text-ink-secondary [word-break:keep-all]">{x.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <P>
        이 법안은 스테이블코인만 다루지 않아요. 코인 거래소의 대주주(지분을 많이 가진 주주)가 지분을 20%(승인받으면 34%)까지만 갖게 하는 내용도 들어 있고, 여기에도 반대가 많아요. 세부 기준을 <W k="시행령" />(정부가 정하는 세부 규칙)에 너무 많이 맡겼다는 지적도 나와요. 스테이블코인 말고도 풀어야 할 쟁점이 여럿이라, 심사가 길어질 수 있어요.
      </P>

      <Sub>정부안의 핵심 다섯 가지</Sub>
      <ol className="space-y-2">
        {RULES.map((x, i) => (
          <li key={x.k} className="flex gap-3 rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary tabular type-caption font-extrabold text-on-primary">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="type-body-md font-bold text-ink">{x.k}</p>
              <p className="mt-0.5 type-body-md leading-relaxed text-ink-secondary ko-justify">{x.v}</p>
            </div>
          </li>
        ))}
      </ol>

      <Sub>‘은행 과반 컨소시엄’은 어떻게 구성될까요</Sub>
      <P>
        정부는 초기에는 은행들이 절반 넘는 지분을 가진 <W k="컨소시엄" />부터 발행을 허용하겠다고 했어요. 은행법은 은행이 다른 회사의 의결권 있는 지분을 원칙적으로 15%까지만 갖게 하니, 이 한도가 그대로라면 과반을 채우는 데 은행이 <B>적어도 네 곳</B> 필요해요.
      </P>
      <ShareBar />

      <Sub>의견이 갈리는 쟁점 네 가지</Sub>
      <Issue
        n={1}
        q="왜 은행이 절반 넘게 가져야 하나요?"
        sides={[
          {
            who: "필요하다",
            body: (
              <>
                은행은 <W k="자금세탁방지" />와 고객 확인, 내부통제(회사 스스로 사고를 막는 관리 체계)를 이미 엄격하게 하고 있어요. 공청회에서 한국금융연구원 이정두 실장은 문제가 생겼을 때 대주주가 돈을 더 넣어야 할 수 있다는 점을 들었어요.
              </>
            ),
          },
          {
            who: "근거가 약하다",
            body: <>준비자산을 이미 100% 쌓는데 왜 은행 지분까지 필요하냐는 반론이에요. 한양대 강형구 교수는 은행 지분이 안정성을 높인다는 학술적 근거가 없다고 했고, 한국블록체인산업진흥협회도 12월 14일 의견서에서 지분 대신 실제로 갚을 능력을 심사하자고 했어요.</>,
          },
        ]}
        hint={<p>‘누가 지분을 갖는가’와 ‘어떤 의무를 지키게 하는가’를 나눠 생각하면 답이 분명해져요. 초기에는 은행 과반으로 시작하되, 상환 실적과 준비자산 공시가 쌓이면 지분 요건을 완화하는 단계적 접근도 쓸 수 있어요. 정부안도 지분 요건을 시행령에 두어 나중에 바꿀 수 있게 했어요.</p>}
      />
      <Issue
        n={2}
        q="코인을 가진 사람에게 이자를 주면 왜 안 되나요?"
        sides={[
          { who: "금지해야 한다", body: <>이자를 주면 겉으로는 예금과 다를 게 없어져요. 그런데 예금보험 같은 보호장치는 없어요. 은행 예금이 코인으로 빠져나가 대출 여력이 줄 수도 있어요. 미국의 지니어스법도 발행사가 보유자에게 이자를 주지 못하게 해요.</> },
          { who: "일부는 허용하자", body: <>영국 중앙은행은 12월 15일, 규모가 커서 영향이 큰 파운드 코인에 적용할 최종 규칙을 내놨어요. 보유만 해도 주는 이자는 금지했지만, 결제처럼 실제로 쓸 때 주는 보상은 허용했어요. 한국에서도 이런 보상을 어디까지 허용할지가 다음 쟁점이 될 수 있어요.</> },
        ]}
        hint={<p>3장의 ‘이자는 누구에게 갈까’와 연결해 써 보세요. 이자를 금지하면 은행 예금은 지켜지지만, 준비자산에서 나오는 이자는 모두 발행사의 몫이 돼요. 그 이익만큼 공시와 상환 의무를 무겁게 지우자는 주장으로 연결할 수 있어요.</p>}
      />
      <Issue
        n={3}
        q="테더 같은 해외 코인에는 같은 규칙이 적용되나요?"
        sides={[
          { who: "정부안", body: <>해외 발행사가 국내에서 발행·상환을 하려면 한국에 지점을 두고 금융위원회에 등록해야 해요. 코인도 따로 신고해야 국내 거래소에서 거래할 수 있어요.</> },
          { who: "비판", body: <>공청회에서 동국대 민세진 교수는 전산 안전이나 해킹 과징금처럼 국내 발행사가 지는 의무 가운데 해외 발행사에는 빠진 것이 있다고 지적했어요. 원화 코인만 규제에 묶이는 역차별이 될 수 있다는 걱정이에요.</> },
        ]}
        hint={<p>‘같은 위험에는 같은 규제’가 핵심 문장이에요. 다만 너무 엄격하면 해외 코인이 국내에서 빠져나가고, 이미 갖고 있던 사람이 곤란해질 수 있다는 점까지 함께 쓰면 균형 잡힌 답안이 돼요.</p>}
      />
      <Issue
        n={4}
        q="준비자산으로 살 만한 국채가 한국에 있나요?"
        sides={[
          { who: "문제", body: <>달러 코인은 만기가 짧은(곧 돈을 돌려받는) 미국 국채로 준비자산을 채워요. 그런데 한국 정부가 정기적으로 발행하는 국채(국고채)는 만기가 가장 짧은 것이 <B>2년</B>이에요. 만기가 길수록 급하게 팔 때 값이 더 흔들려요. 4장의 코인런 계산기에서 본 ‘급하게 팔 때 깎이는 비율’이 커질 수 있다는 뜻이에요.</> },
          { who: "엇갈린 해법", body: <>자본시장연구원은 2025년 8월 보고서에서 단기 국고채 도입이 필요하다고 했어요. 한국은행이 발행하는 통화안정증권 같은 대안은 물량과 유동성(쉽게 사고팔 수 있는 정도)이 부족할 수 있다고 봤어요. 반대로 한국은행은 같은 달, 특정 시장을 위해 단기 국고채를 발행하는 것은 부적절하고 통화안정증권을 쓰는 편이 낫다고 답했어요.</> },
        ]}
        hint={<p>단기 국고채를 새로 발행하면 준비자산은 더 안전해지지만, 만기가 짧은 만큼 정부가 빚을 자주 새로 내서 갚아야 하는 부담이 생겨요. 스테이블코인 정책이 국채시장과 재정 제도로 이어진다는 걸 보여 주면 답안이 한층 깊어져요.</p>}
      />
      <Remember>정부안의 핵심은 100% 준비자산과 즉시 상환이고, 쟁점은 발행을 ‘누구에게’ 맡길지예요.</Remember>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 7. 금융공기업의 역할                                                     */
/* ------------------------------------------------------------------ */

type Stage = "진행 중" | "추진 계획" | "검토·협의" | "시험 완료" | "관련 사업";

const STAGE: Record<Stage, string> = {
  "진행 중": "bg-primary text-on-primary",
  "추진 계획": "bg-[#efeaff] text-[#3d28c4]",
  "검토·협의": "bg-[#ffe6cc] text-[#9a4a0b]",
  "시험 완료": "bg-[#e3f5ea] text-[#1d6e43]",
  "관련 사업": "bg-canvas-soft text-ink-secondary",
};

interface Org {
  id: string;
  name: string;
  /** 원래 하는 일 — 기관을 처음 듣는 사람을 위한 한 줄 */
  base: string;
  stage: Stage;
  one: string;
  facts: ReactNode[];
  see: ReactNode;
}

const STOPS: { n: string; title: string; text: ReactNode; orgs: Org[] }[] = [
  {
    n: "1",
    title: "규칙을 만들고 감독해요",
    text: (
      <>
        정부안에서 코인을 발행해도 된다고 허가(인가)하는 곳은 정부 부처인 금융위원회예요. <B>한국은행</B>은 코인이 늘어도 금리 정책이 제대로 통하는지를 살펴요. <B>금융감독원</B>은 금융회사가 규칙을 지키는지 검사하는 기관인데, 코인 발행사를 어떻게 감독할지는 아직 법으로 정해지지 않았어요.
      </>
    ),
    orgs: [
      {
        id: "bok",
        name: "한국은행",
        base: "돈을 발행하고 금리로 물가를 관리하는 중앙은행",
        stage: "진행 중",
        one: "통화 질서를 지키고, 예금토큰 시험을 이끌어요",
        facts: [
          <>기관용 CBDC와 은행의 예금토큰을 시험하는 프로젝트 한강 2단계를 이끌고 있어요.</>,
          <>원화 스테이블코인의 민간 발행에는 찬성하되, 은행이 주도하는 컨소시엄이어야 한다는 입장이에요. 신현송 총재는 정부와 합의한 안을 “은행이 일단 50%+1”이라고 설명했어요. 은행 지분이 절반을 넘는 구조라는 뜻이에요.</>,
          <>정부안대로라면 ‘중요’ 코인의 발행사에 자료 제출과 공동검사를 요구할 수 있어요.</>,
        ],
        see: <>한국은행은 금리로 돈의 양을 조절하는 기관인데, 스테이블코인이 널리 쓰이면 직접 조절하기 어려운 민간 발행 돈이 늘어나요. 통화정책의 효과, 금융안정, 지급결제 세 가지로 나눠 정리해 두면 좋아요.</>,
      },
      {
        id: "fss",
        name: "금융감독원",
        base: "금융회사가 법과 규칙을 지키는지 검사하고 감독하는 기관",
        stage: "검토·협의",
        one: "감독의 빈틈을 메울 내용을 정부안에 일부 반영하고 있다고 밝혔어요",
        facts: [
          <>10월 19일 국정감사에서 이찬진 원장은 디지털자산 감독이 여러 기관에 흩어져 있다는 지적을 받고, 이를 보완할 내용을 정부안에 일부 반영하고 있다고 답했어요.</>,
          <>자금세탁방지 감독은 금융정보분석원(FIU, 자금세탁이 의심되는 거래를 분석하는 기관)과 협력을 강화하고 있다고 했어요.</>,
        ],
        see: <>금융위·금감원·FIU·한국은행이 나눠 맡은 감독에 빈틈이 생기지 않게 하려면 어떻게 해야 하는지가 핵심 질문이에요. ‘같은 기능, 같은 위험, 같은 규제’라는 원칙과 함께 기억해 두세요.</>,
      },
    ],
  },
  {
    n: "2",
    title: "코인을 발행해요",
    text: (
      <>
        정부안대로 은행 과반 컨소시엄이 발행을 맡는다면, 은행 가운데 정책금융(정부 정책에 따라 필요한 곳에 자금을 공급하는 일)을 하는 <B>IBK기업은행</B>이 발행에 참여할 수 있어요. 아직 확정된 것은 없어요.
      </>
    ),
    orgs: [
      {
        id: "ibk",
        name: "IBK기업은행",
        base: "중소기업 지원을 맡은 국책은행",
        stage: "검토·협의",
        one: "중소기업의 거래에 쓰일 디지털 돈을 준비해요",
        facts: [
          <>장민영 행장은 5월 간담회에서 원화 스테이블코인은 은행끼리 연합해야 하는 상황이 올 것이라고 했어요. 컨소시엄 참여가 확정됐다는 발표는 아직 없고, 12월에 KB금융이 기업은행 등과 함께할 수 있는지 알아보고 있다는 보도가 나왔어요.</>,
          <>프로젝트 한강에는 1단계부터 참여했고, GS25 편의점에서 예금토큰으로 결제하는 시험을 준비해 왔어요. 다만 한강 2단계의 일반인 시험이 2027년 상반기로 미뤄졌어요.</>,
          <>11월 블록체인 행사에서는 기업은행 이강효 과장이, 컨소시엄마다 기술이 다르면 돈이 여러 곳에 갇힌다며 공통 표준을 만들자고 제안했어요.</>,
        ],
        see: <>다른 은행과 구분되는 키워드는 ‘중소기업’이에요. 물품 대금을 빨리 정산받으면 중소기업의 자금 사정이 나아진다는 점을 정책금융의 역할과 연결해 보세요.</>,
      },
    ],
  },
  {
    n: "3",
    title: "준비자산을 보관해요",
    text: (
      <>
        4장에서 본 것처럼 준비자산은 ‘어디에 맡겼는지’가 중요해요. 법안은 은행 등 관리기관에 맡기라고 하는데, 국채와 증권을 오래 보관해 온 <B>한국예탁결제원</B>이 이 일을 맡겠다고 준비하고 있어요. 예탁원이 관리기관에 포함될지는 아직 정해지지 않았어요.
      </>
    ),
    orgs: [
      {
        id: "ksd",
        name: "한국예탁결제원",
        base: "주식·채권 같은 증권을 한곳에 모아 보관하고 결제를 처리하는 기관",
        stage: "추진 계획",
        one: "준비자산을 보관하고 확인하는 일을 맡으려고 준비해요",
        facts: [
          <>
            이윤수 사장은 6월 보도된 인터뷰에서, 법이 만들어져 원화 스테이블코인이 나오면 국채와 단기금융상품 같은 준비자산의 보관·관리·검증(<W k="수탁" />)을 추진하겠다고 밝혔어요.
          </>,
          <>
            2027년 2월 4일 시행되는 <W k="토큰증권" />(주식·채권 같은 증권을 블록체인에 기록한 것) 제도에 맞춰, 발행한 양과 유통되는 양이 같은지 확인하는 플랫폼을 만들고 있어요.
          </>,
        ],
        see: <>‘발행한 양만큼 정말 있는가’를 확인하는 일은 예탁원이 증권에서 늘 해 온 일이에요. 증권의 총량을 관리해 온 경험을 코인의 준비자산 확인에 쓸 수 있다고 설명하면 자연스러워요.</>,
      },
    ],
  },
  {
    n: "4",
    title: "결제에 쓸 수 있게 해요",
    text: (
      <>
        발행하고 보관하는 것만으로는 돈 구실을 하지 못해요. 가게에서 쓰이고, 증권을 사고팔 때 쓰이고, 지역상품권으로도 쓰여야 해요. 이렇게 쓸 수 있는 결제망을 만드는 곳이 <B>금융결제원</B>, <B>코스콤</B>, <B>한국조폐공사</B>예요. 실제 가게에서 쓰는 일은 예금토큰 쪽이 앞서 있고, 스테이블코인은 법이 생길 때를 대비해 기술 시험을 하는 단계예요.
      </>
    ),
    orgs: [
      {
        id: "kftc",
        name: "금융결제원",
        base: "계좌이체 때 은행과 은행을 이어 주는 금융공동망을 운영하는 기관",
        stage: "진행 중",
        one: "예금토큰 결제망을 넓히고, 스테이블코인도 미리 시험해요",
        facts: [
          <>예금토큰: 7월에 과학기술정보통신부·한국인터넷진흥원 사업을 맡아, 가게의 결제망을 프로젝트 한강에 연결하고 있어요. 은행 9곳, 결제대행사 8곳, 편의점 회사 2곳(GS리테일·BGF리테일)이 함께해요.</>,
          <>스테이블코인: 발행·상환·송금부터 준비자산 관리, 자금세탁방지까지 한 번에 시험해 볼 수 있는 테스트베드(시험 환경)를 만들고 있어요. 9월 보도에 나온 완료 목표는 12월 18일인데, 완료 여부는 아직 확인하지 못했어요. 상용화가 아니라 법에 앞서 기술을 확인하려는 사업이라고 설명했어요.</>,
          <>6월에는 발행사의 준비자산이 정말 있는지 제3자가 확인하는 시스템의 특허를 출원했다는 보도도 나왔어요.</>,
        ],
        see: <>결제수단은 받아 주는 가게가 많아야 쓸모가 생겨요. 이런 성질을 ‘네트워크 효과’라고 해요. 여러 은행이 함께 쓰는 공동망을 운영해 온 기관이 왜 이 일을 맡는지 설명할 수 있어야 해요.</>,
      },
      {
        id: "koscom",
        name: "코스콤",
        base: "증권시장의 전산 시스템을 만들고 운영하는 기관",
        stage: "시험 완료",
        one: "증권을 살 때 코인으로 결제하는 방식을 시험했어요",
        facts: [
          <>2025년 9월에는 ‘KSDC’ 등 원화 스테이블코인 관련 상표 다섯 건을 출원하고, 전담 조직을 사장 직속으로 올렸다고 밝혔어요.</>,
          <>
            토큰증권을 살 때 스테이블코인으로 결제하는 방식을 2025년 7월부터 시험(<W k="개념검증" />)했고, 같은 해 12월 시연을 마쳤다는 언론 보도가 나왔어요. 투자자 예탁금(주식을 사려고 증권사에 넣어 둔 돈)을 스테이블코인으로 바꿔 쓴다고 가정한 시험이고, 실제 서비스는 제도가 갖춰진 뒤에 개발할 예정이에요.
          </>,
        ],
        see: <>증권과 돈이 같은 순간에 맞바뀌면, 한쪽만 주고 못 받는 위험이 사라져요. ‘동시결제’라는 말과 함께 기억해 두세요.</>,
      },
      {
        id: "komsco",
        name: "한국조폐공사",
        base: "지폐와 여권, 상품권, 기념주화를 만드는 공기업",
        stage: "시험 완료",
        one: "지폐와 상품권을 만들던 곳이 디지털 상품권을 시험했어요",
        facts: [
          <>9월 18일, 토스와 함께 블록체인 디지털화폐로 지역사랑상품권을 충전하고 결제하고 정산하는 기술 시험(기술검증)을 마쳤다고 발표했어요.</>,
          <>실제 서비스와 분리된 시험 환경이었고, 거래 정보가 밖으로 드러나지 않게 보호하는 구조도 함께 점검했어요.</>,
          <>성창훈 사장은 10월 인터뷰에서 스테이블코인은 IBK기업은행과 공동연구를 하고 있지만, 법이 정비되지 않아 지금은 준비하는 단계라고 했어요.</>,
        ],
        see: <>현금 사용이 줄어드는 시대에 조폐공사가 어떤 사업으로 넓혀 가는지 보여 주는 사례예요. 지폐 위조를 막아 온 기술과 경험을 디지털 결제수단에 쓴다고 쓰면 좋아요.</>,
      },
    ],
  },
  {
    n: "5",
    title: "사고가 났을 때 이용자를 보호해요",
    text: (
      <>
        은행이 망하면 <B>예금보험공사</B>가 한 금융회사에서 한 사람당 1억 원까지 예금을 대신 돌려줘요. 그럼 디지털로 바뀐 내 돈도 보호받을 수 있을까요? 답은 돈의 종류에 따라 달라요.
      </>
    ),
    orgs: [
      {
        id: "kdic",
        name: "예금보험공사",
        base: "금융회사가 문을 닫으면 예금자에게 예금을 대신 돌려주는 기관",
        stage: "검토·협의",
        one: "예금토큰은 보호하는 방향으로 협의 중이고, 스테이블코인은 아직 대상이 아니에요",
        facts: [
          <>김성식 사장은 12월 9일 기자간담회에서 예금토큰은 예금에 바탕을 두므로 예금보험을 적용할 수 있다고 보고 한국은행 등과 협의 중이라고 했어요.</>,
          <>스테이블코인은 미국과 유럽도 아직 예금보험을 적용하지 않고, 지금 정부안도 고려하지 않는 것으로 안다고 했어요.</>,
          <>준비자산을 맡은 금융회사가 무너지는 경우는 법안이 구체화되면 다시 따져 볼 문제라고 했어요. 4장에서 본 USDC 사례와 같은 상황이에요.</>,
        ],
        see: <>‘왜 같은 100만 원인데 하나는 보호되고 하나는 안 될까’가 좋은 연습 질문이에요. 돌려줄 책임이 은행에 있는지 발행사에 있는지로 답을 시작하면 돼요.</>,
      },
    ],
  },
];

function OrgCard({ o }: { o: Org }) {
  return (
    <section className="rounded-2xl bg-canvas px-4 py-4 shadow-level-1 sm:px-5">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="type-heading-sm text-ink">{o.name}</h4>
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] leading-4 font-bold", STAGE[o.stage])}>{o.stage}</span>
      </div>
      <p className="mt-0.5 type-caption text-ink-mute [word-break:keep-all]">{o.base}</p>
      <p className="mt-1.5 type-body-md font-semibold text-primary-text [word-break:keep-all]">{o.one}</p>
      <ul className="mt-2.5 space-y-2">
        {o.facts.map((f, i) => (
          <li key={i} className="flex gap-2 type-body-md leading-relaxed text-ink-secondary">
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
            <span className="min-w-0 flex-1 ko-justify">{f}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-dashed border-hairline pt-3">
        <p className="flex items-center gap-1.5 type-caption font-bold text-ink">
          지원자라면 <Tag kind="view" />
        </p>
        <p className="mt-1 type-body-md leading-relaxed text-ink-secondary ko-justify">{o.see}</p>
      </div>
      <Link href={`/companies/${o.id}`} className="mt-3 inline-flex items-center gap-1 type-caption font-bold text-primary-text hover:underline">
        {o.name} 채용 일정 보기 <ArrowRight className="h-3 w-3" strokeWidth={2.4} />
      </Link>
    </section>
  );
}

/** 한눈에 보는 기관별 역할 — 다섯 가지 역할과 기관 */
function RouteMap() {
  return (
    <div className="rounded-2xl bg-canvas px-4 py-4 shadow-level-1 sm:px-5">
      <p className="type-body-md font-bold text-ink [word-break:keep-all]">한눈에 보는 기관별 역할</p>
      <p className="type-caption text-ink-mute [word-break:keep-all]">누르면 해당 설명으로 이동해요. 2026년 12월 18일까지 공개된 자료 기준이고, 연도가 없는 날짜는 모두 2026년이에요.</p>
      <ol className="mt-3 space-y-2">
        {STOPS.map((s) => (
          <li key={s.n}>
            <button type="button" onClick={() => document.getElementById(`sc-stop-${s.n}`)?.scrollIntoView({ behavior: "smooth", block: "start" })} className="flex w-full items-start gap-3 rounded-xl px-1 py-1.5 text-left hover:bg-ev-written-soft">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-dark tabular type-caption font-bold text-on-primary">{s.n}</span>
              <span className="min-w-0 flex-1">
                <span className="block type-body-md font-semibold text-ink [word-break:keep-all]">{s.title}</span>
                <span className="mt-1 flex flex-wrap gap-1.5">
                  {s.orgs.map((o) => (
                    <span key={o.id} className={cn("rounded-full px-2.5 py-1 type-caption leading-4 font-semibold", STAGE[o.stage])}>
                      {o.name} · {o.stage}
                    </span>
                  ))}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-3 border-t border-dashed border-hairline pt-2.5 type-caption text-ink-mute [word-break:keep-all]">
        ‘진행 중’은 사업을 하고 있다는 뜻이에요. ‘추진 계획’은 하겠다고 밝힌 것, ‘검토·협의’는 정해진 것 없이 살펴보는 중, ‘시험 완료’는 기술 시험을 마친 것이에요.
      </p>
    </div>
  );
}

const SIDE: Org = {
  id: "hf",
  name: "한국주택금융공사",
  base: "보금자리론·주택연금 같은 주택금융을 공급하는 공공기관",
  stage: "관련 사업",
  one: "코인이 아니라 채권을 블록체인으로 발행했어요",
  facts: [
    <>
      5월 8일, 공공기관 가운데 처음으로 디지털채권 발행에 성공했다고 발표했어요. 홍콩 금융당국의 시스템과 연결된 플랫폼에서 <B>2억 달러</B>를 2년 만기로 빌렸어요.
    </>,
    <>
      발행부터 결제까지 블록체인에서 처리해, 채권을 판 돈을 받기까지 걸리는 시간이 <B>5영업일에서 3영업일</B>로 줄었어요.
    </>,
  ],
  see: (
    <>
      스테이블코인과 헷갈리지 않게 구분하는 것이 먼저예요. 코인은 ‘돈’을, 디지털채권은 ‘빚 문서’를 토큰으로 만든 거예요. <W k="외화표시채권" />으로 자금을 조달하는 비용과 시간을 줄인 사례로 쓰면 돼요.
    </>
  ),
};

function MapChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            스테이블코인이 제대로 쓰이려면 <B>다섯 가지 역할</B>(감독·발행·보관·결제·보호)이 필요하고, 역할마다 맡은 기관이 달라요.
          </>,
          <>
            가게 결제와 정부 예산 집행에 실제로 쓰는 일은 <B>예금토큰</B>이 앞서 있고, 스테이블코인은 <B>준비와 시험</B> 단계예요. 법이 아직 없기 때문이에요.
          </>,
          <>
            기관마다 ‘진행 중’인지 ‘계획’인지가 달라요. <B>진행 상황을 구분해 쓰는 것</B>만으로도 답안이 정확해져요.
          </>,
        ]}
      />
      <Pic src="roles" alt="작은 마을을 위에서 내려다본 그림. 감시탑 앞의 심판, 코인을 찍어 내는 작업장, 열쇠를 든 금고지기, 가게 계산대, 구명튜브를 든 사람이 길을 따라 차례로 있어요" caption="감독, 발행, 보관, 결제, 보호. 다섯 가지 역할을 여러 기관이 나눠 맡아요." />
      <P>이제 처음의 질문으로 돌아가요. 민간 회사가 발행하는 코인인데, 왜 금융공기업 여러 곳이 관여할까요? 감독부터 이용자 보호까지, 역할마다 어떤 기관이 무슨 일을 맡는지 살펴봐요. 기관마다 일이 어디까지 진행됐는지도 표시했어요. 다섯 가지 역할에 여덟 곳이 나오고, 끝에 스테이블코인과 헷갈리기 쉬운 사업을 한 주택금융공사를 참고로 더해 모두 아홉 곳이에요.</P>
      <RouteMap />
      {STOPS.map((s) => (
        <div key={s.n} className="space-y-3">
          <Sub id={`sc-stop-${s.n}`}>
            <span className="text-primary-text">역할 {s.n}.</span> {s.title}
          </Sub>
          <P>{s.text}</P>
          {s.orgs.map((o) => (
            <OrgCard key={o.id} o={o} />
          ))}
        </div>
      ))}

      <Sub>참고 — 코인이 아니라 채권을 블록체인으로 발행한 곳</Sub>
      <P>스테이블코인 사업은 아니지만 같은 기술을 먼저 써 본 공기업도 있어요. 함께 알아 두면 개념을 구분하는 데 도움이 돼요.</P>
      <OrgCard o={SIDE} />

      <Sub>산업은행·수출입은행·무역보험공사는요?</Sub>
      <P>
        세 기관이 스테이블코인으로 직접 하는 사업이나 공식 입장은 찾지 못했어요. 그러니 답안에 “수출입은행이 스테이블코인을 추진한다”라고 쓰면 안 돼요. 다만 무역 현장에서는 이미 문제가 생기고 있어요.
      </P>
      <P>
        신흥국의 수입업자가 달러 송금이 어렵다며 테더로 대금을 내겠다고 하는 경우가 있어요. 그런데 한국에는 수출기업이 코인으로 받은 수출대금을 신고하는 표준 절차가 없어요. 12월 3일 시행된 외국환거래법 개정은 코인을 나라 밖으로 옮기는 사업자를 등록하게 한 것이고, 수출대금을 코인으로 받는 절차를 마련한 것은 아니에요.
      </P>
      <P>
        불법 거래가 적발된 일도 있어요. 관세청 대구본부세관은 2025년 10월, 테더 같은 스테이블코인으로 한국과 베트남 사이의 돈 <B>9,200억 원</B>어치를 대신 주고받은 <W k="환치기" />(은행을 거치지 않고 몰래 돈을 주고받는 불법 외환거래) 조직을 적발했다고 발표했어요. 베트남에서 돈을 받은 이용자 상당수가 수출업체였어요.
      </P>
      <Note title="수은·무보 지원자라면 이렇게 연결해 볼 수 있어요">
        <p>무역금융과 무역보험은 ‘물건을 보냈고, 돈이 들어온다’는 사실을 서류로 확인하는 일에서 출발해요. 대금이 코인으로 오가기 시작하면 무엇으로 입금을 확인하고, 환율과 상대방의 위험을 어떻게 볼지 새로 정해야 해요.</p>
        <p>기관의 사업으로 단정하지 말고, ‘제도가 마련되면 이런 준비가 필요하다’고 제안하는 형식으로 쓰는 것이 안전해요.</p>
      </Note>
      <Remember>감독은 한은·금감원, 발행은 기업은행(후보), 보관은 예탁원, 결제는 금결원·코스콤·조폐공사, 보호는 예보. 역할별로 외우면 헷갈리지 않아요.</Remember>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 8. 논술·면접                                                          */
/* ------------------------------------------------------------------ */

const FRAME = [
  { step: "정의를 한 문장으로 쓰기", text: "값을 법정화폐에 1대 1로 고정하고, 그만큼의 준비자산을 쌓아 두는 민간의 지급수단이라고 시작해요. 예금토큰·CBDC와 다른 점을 ‘돌려줄 책임’으로 한 줄 덧붙여요." },
  { step: "장점은 돈이 거치는 단계로 설명하기", text: "중개 단계가 줄어 정산이 빨라지고 수수료가 낮아질 수 있다는 점을 들어요. 예금토큰과 비교하는 문제라면 예금토큰에는 사용 조건을 붙일 수 있다는 점(5장)도 들어요. 기대되는 효과이므로 ‘~할 수 있다’로 써요." },
  { step: "위험을 세 가지로 묶기", text: "이용자의 손해(디페깅·코인런·보호 공백), 통화·금융 질서(통화정책·은행 중개·금산분리), 외환 규제 우회로 나눠요. USDC 사례의 숫자 하나를 붙이면 설득력이 생겨요." },
  { step: "조건을 붙여 입장 정하기", text: "찬성과 반대 중 하나를 고르기보다 ‘이 조건이 갖춰진다면’으로 써요. 준비자산의 질과 공시, 즉시 상환, 감독 체계가 대표 조건이에요." },
  { step: "지원 기관의 역할로 마무리하기", text: "7장의 다섯 가지 역할 가운데 지원 기관이 맡은 것을 골라, 그 기관이 할 일 한 가지로 끝내요." },
];

const QS = [
  "원화 스테이블코인 도입의 필요성과 위험을 논하고, 바람직한 발행 구조를 제시하시오.",
  "스테이블코인과 예금토큰을 비교하고, 지급결제 제도에서 각각의 역할을 논하시오.",
  "스테이블코인 확산이 통화정책과 은행의 금융중개에 미치는 영향을 설명하시오.",
];

const CONCEPTS: { k: string; v: string; to: number }[] = [
  { k: "뱅크런", v: "코인런은 뱅크런과 구조가 같아요. 먼저 온 사람이 다 받고 손해는 남은 사람이 떠안으니, 불안하면 모두 서둘러 바꾸는 것이 각자에게는 합리적인 선택이 돼요.", to: CH.risk },
  { k: "시뇨리지", v: "화폐를 만드는 쪽의 이익이에요. 발행사가 준비자산의 이자를 갖는 구조를 설명할 때 써요.", to: CH.market },
  { k: "신용창조", v: "은행은 받은 예금을 대출해 주며 시중의 돈을 늘려요. 예금이 코인으로 옮겨 가고 그 돈이 국채에 묶이면 은행이 빌려줄 여력이 줄어요.", to: CH.risk },
  { k: "정보의 비대칭", v: "이용자는 준비자산이 정말 있는지 직접 확인할 수 없어요. 그래서 공시와 외부 검증, 별도 보관이 필요해요.", to: CH.law },
  { k: "네트워크 효과", v: "많은 사람이 쓸수록 쓸모가 커져요. 달러 코인이 시장을 거의 다 차지한 까닭이자, 공통 표준이 필요한 까닭이에요.", to: CH.map },
  { k: "통화 대체", v: "자국 통화 대신 외국 돈을 쓰는 현상이에요. 달러 코인이 있으면 휴대폰만으로 이런 일이 더 쉽게 일어나요.", to: CH.market },
];

const QNA: [string, string, string][] = [
  ["한국은행", "민간이 원화 코인을 발행하면 통화정책은 어떻게 되나요?", "조절하기 어려운 돈이 늘고 예금이 빠져나간다는 두 가지 경로로 답해요. 대응책으로는 은행 주도 발행과, 정부안이 ‘중요’ 코인에 대해 한국은행에 준 공동검사 요구권을 들어요."],
  ["금융감독원", "스테이블코인 감독에서 가장 먼저 볼 것은 무엇인가요?", "준비자산이 발행잔액만큼 있는지, 바로 현금이 되는지, 따로 보관돼 있는지 순서로 답해요."],
  ["예금보험공사", "스테이블코인도 예금보험으로 보호해야 할까요?", "돌려줄 책임이 은행이 아니라 발행사에 있다는 점부터 짚어요. 미국과 유럽도 아직 적용하지 않는다는 사실과, 준비자산을 맡은 은행이 무너지는 경우를 나눠 말해요."],
  ["IBK기업은행", "중소기업에는 무엇이 좋아지나요?", "대금 정산이 빨라져 자금 사정이 나아질 수 있다는 점을 들고, 법과 표준이 먼저라는 조건을 붙여요."],
  ["한국예탁결제원", "준비자산 보관을 왜 예탁원이 맡아야 하나요?", "발행한 양과 실제로 있는 양을 맞추는 일을 증권에서 해 왔다는 경험으로 답해요. 다만 정부안은 관리기관을 ‘은행 등’이라고만 적었다는 점도 함께 말해요."],
  ["금융결제원", "예금토큰 결제가 카드보다 나은 점은요?", "중간 단계가 줄어 가맹점 수수료와 정산 기간을 줄일 수 있다고 답하되, 아직 시험 단계라는 점도 짚어요."],
];

function EssayChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            답안은 <B>정의 → 장점 → 위험 → 조건부 입장 → 지원 기관</B> 순서로 구성해요.
          </>,
          <>
            코인 용어를 <B>필기에서 배운 경제학 개념</B>으로 바꿔 쓰면 답안이 더 탄탄해져요.
          </>,
          <>
            법안은 아직 통과되지 않았으니 <B>‘정부안에 따르면’</B>을 꼭 붙여요.
          </>,
        ]}
      />
      <Pic src="essay" alt="책상에서 답안을 쓰는 사람 머리 위로 방패, 저울, 은행 건물이 그려진 생각 풍선이 떠 있는 그림" />
      <P>
        여기까지 읽었다면 재료는 다 모였어요. 이제 순서만 잡으면 돼요. 아래 문제는 금콩이 만든 연습용이에요. 실제 금융공기업 시험에 출제됐다고 확인된 문제는 아니에요.
      </P>
      <section className="rounded-2xl bg-ev-written-soft px-5 py-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="type-heading-sm text-ink">논술로 나온다면</h3>
          <Tag kind="view" />
        </div>
        <p className="mt-2 type-caption font-bold text-primary-text">이런 문제를 생각해 볼 수 있어요</p>
        <ul className="mt-1 space-y-1 type-body-md text-ink [word-break:keep-all]">
          {QS.map((q) => (
            <li key={q}>· {q}</li>
          ))}
        </ul>
        <p className="mt-3.5 type-caption font-bold text-primary-text">이 순서로 뼈대를 세워요</p>
        <ol className="mt-1.5 space-y-2.5">
          {FRAME.map((f, i) => (
            <li key={f.step} className="flex gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-dark tabular text-[11px] font-bold text-on-primary">{i + 1}</span>
              <p className="min-w-0 flex-1 type-body-md leading-relaxed text-ink ko-justify">
                <b>{f.step}.</b> {f.text}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-3 type-caption text-ink-secondary [word-break:keep-all]">모범답안이 아니라 순서를 잡는 뼈대예요.</p>
      </section>

      <Sub>찬성과 반대를 나란히 놓으면</Sub>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl bg-canvas px-5 py-4 shadow-level-1">
          <p className="type-heading-sm text-[#1d6e43]">도입하자</p>
          <ul className="mt-2 space-y-2 type-body-md leading-relaxed text-ink-secondary">
            <li>· 달러 코인이 먼저 자리 잡기 전에 원화의 쓰임새를 지켜야 해요.</li>
            <li>· 결제와 송금의 중간 단계가 줄어 빠르고 싸질 수 있어요.</li>
            <li>· 수출대금을 코인으로 받는 표준 절차가 없는데, 코인으로 대금을 내겠다는 요청은 이미 나오고 있어요.</li>
          </ul>
        </div>
        <div className="rounded-2xl bg-canvas px-5 py-4 shadow-level-1">
          <p className="type-heading-sm text-[#a8325a]">서두르지 말자</p>
          <ul className="mt-2 space-y-2 type-body-md leading-relaxed text-ink-secondary">
            <li>· 100%를 쌓아도 코인런이 일어날 수 있고, 예금보험도 없어요.</li>
            <li>· 은행 예금이 빠져나가면 대출이 줄고 통화정책이 약해질 수 있어요.</li>
            <li>· 이미 계좌이체와 간편결제가 편리해, 원화 코인이 얼마나 쓰일지 알 수 없어요.</li>
          </ul>
        </div>
      </div>

      <Sub>필기 개념으로 바꿔 말하기</Sub>
      <div className="grid gap-2.5 md:grid-cols-2">
        {CONCEPTS.map((x) => (
          <div key={x.k} className="rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
            <div className="flex items-center justify-between gap-2">
              <p className="type-heading-sm text-ink">{x.k}</p>
              <GoChip to={x.to}>{x.to + 1}장에서 보기</GoChip>
            </div>
            <p className="mt-1.5 type-body-md leading-relaxed text-ink-secondary ko-justify">{x.v}</p>
          </div>
        ))}
      </div>

      <Sub>기관별 면접 질문 연습</Sub>
      <P>결론을 먼저 말하고, 숫자나 사례 하나를 붙이고, 기관의 일과 연결해 끝내요. 모두 금콩이 만든 예상 질문이에요.</P>
      <div className="space-y-2.5">
        {QNA.map(([org, q, a]) => (
          <div key={org} className="rounded-2xl bg-canvas px-5 py-4 shadow-level-1">
            <p className="type-caption font-bold text-primary-text">{org}</p>
            <p className="mt-0.5 type-body-md font-bold text-ink [word-break:keep-all]">“{q}”</p>
            <p className="mt-1 type-body-md leading-relaxed text-ink-secondary ko-justify">{a}</p>
          </div>
        ))}
      </div>
      <Remember>좋은 답안은 ‘찬성이냐 반대냐’가 아니라 ‘어떤 조건이면 되느냐’를 말해요.</Remember>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 9. 정리                                                               */
/* ------------------------------------------------------------------ */

const SHEET: [string, string][] = [
  ["2,766억 달러", "세계 스테이블코인 시가총액 (2026년 12월 7일). 99% 이상이 달러 코인"],
  ["약 87%", "그중 USDT와 USDC 두 코인의 비중"],
  ["0.88달러", "2023년 3월 SVB 파산 때 USDC가 떨어진 값 (미국 연준 자료로는 0.86달러). 준비자산의 약 8%가 그 은행에 있었어요"],
  ["50억 원 · 100%", "정부안의 발행사 자기자본 기준과 준비자산 비율 (모두 ‘이상’)"],
  ["1조 원", "정부안에서 ‘중요’ 코인으로 지정할 수 있는 발행잔액 기준"],
  ["8만 1,000개", "프로젝트 한강 1단계 전자지갑 수 (2025년 4~6월, 은행 7곳)"],
  ["1억 원", "예금자보호 한도 (금융회사별 1인당). 스테이블코인에는 적용되지 않아요"],
];

const TRAPS = [
  "한국에서 원화 스테이블코인이 합법화됐다 → 법안은 국회에 있고, 2026년 12월 18일 현재 소위원회 심사가 시작되지 않았어요.",
  "은행만 발행할 수 있다 → 정부안은 ‘은행 과반 컨소시엄부터’예요. 핀테크가 최대주주가 될 수 있어요.",
  "프로젝트 한강은 스테이블코인이다 → 은행이 책임지는 예금토큰과 기관용 CBDC의 시험이에요.",
  "준비자산이 100%면 안전하다 → 어디에 맡겼는지, 얼마나 빨리 현금이 되는지도 봐야 해요.",
  "한국은행은 원화 스테이블코인에 반대한다 → 민간 발행에 찬성하되 은행 주도를 요구해요.",
  "주택금융공사가 스테이블코인을 발행했다 → 블록체인으로 발행한 달러 ‘채권’이에요.",
];

const WATCH = [
  { when: "2027년 1월 18일", text: "미국 지니어스법 시행" },
  { when: "2027년 1월", text: "한국은행 원화 국제결제망 정식 운영 예정 (나라 밖에서도 원화를 주고받게 하는 망으로, 9월에 시범운영을 했어요)" },
  { when: "2027년 2월 4일", text: "한국 토큰증권 제도 시행, 예탁결제원 플랫폼 개장 예정" },
  { when: "2027년 상반기", text: "프로젝트 한강 2단계 일반인 시험 시작 목표" },
  { when: "2027년 6~12월", text: "서울시 지역사랑상품권의 예금토큰 정산 시험" },
  { when: "날짜 미정", text: "정부안을 담은 법안의 국회 소위원회 심사" },
];

const MORE = [
  { href: "/magazine/10", label: "수은 논술, 시험 전에 읽는 네 주제" },
  { href: "/magazine/8", label: "산업은행 딥다이브 — 돈 버는 법부터 부서까지" },
  { href: "/magazine/7", label: "국민성장펀드 처음부터 끝까지 — 산은 논술·면접" },
];

/** 확인한 자료 — 읽는 흐름을 끊지 않게 마지막에 접어 둬요 */
const REFS: { t: string; items: [string, string][] }[] = [
  {
    t: "법안과 국회",
    items: [
      ["정책브리핑·금융위원회, 디지털자산법 제정안 (2026.11.24)", "https://www.korea.kr/news/policyNewsView.do?newsId=148976382"],
      ["서울경제, 준비자산·중요 토큰·해외 발행사 (11.24)", "https://m.sedaily.com/article/20118430"],
      ["SR타임스, 은행 과반과 15% 한도 (12.1)", "http://www.srtimes.kr/news/articleView.html?idxno=219191"],
      ["파이낸셜뉴스, 공청회 발언 (12.4)", "https://www.fnnews.com/news/202612040630536857"],
      ["서울경제TV, 공청회 (12.3)", "https://www.sentv.co.kr/article/view/sentv202612030273"],
      ["블록미디어, 국회 심사 중단 (12.17)", "https://www.blockmedia.co.kr/archives/1180444"],
      ["법률신문·법무법인 세종, 제정안 해설 (11.26)", "https://www.lawtimes.co.kr/news/articleView.html?idxno=230148"],
      ["연합뉴스(koreancenter.or.kr 게재), 블록체인산업진흥협회 의견서 (12.14)", "https://www.koreancenter.or.kr/news/articleView.html?idxno=1453702"],
      ["자본시장연구원, 스테이블코인과 단기 국고채 (2025.8.11)", "https://www.kcmi.re.kr/report/report_view?report_no=2149"],
      ["SBS Biz, 단기 국고채에 대한 한국은행 답변 (2025.8.19)", "https://biz.sbs.co.kr/amp/article/20000254001"],
    ],
  },
  {
    t: "해외 제도와 시장",
    items: [
      ["미국 OCC, 지니어스법 최종 규칙 (2026.10.21)", "https://www.occ.gov/news-issuances/news-releases/2026/nr-occ-2026-92.html"],
      ["브릿지경제, 지니어스법 시행일과 국내 은행 움직임 (12.2)", "https://www.viva100.com/article/20261202500913"],
      ["세인트루이스 연방준비은행, 지급용 스테이블코인 규제 (2025.12)", "https://www.stlouisfed.org/on-the-economy/2025/dec/regulated-payment-stablecoins-become-reality-us"],
      ["백악관, 지니어스법 설명 자료 (2025.7)", "https://www.whitehouse.gov/fact-sheets/2025/07/fact-sheet-president-donald-j-trump-signs-genius-act-into-law/"],
      ["지디넷코리아, 영국 최종 규칙 (12.18)", "https://zdnet.co.kr/view/?no=20261218081320"],
      ["CoinGeek, 2026년 스테이블코인 결산 (12.14)", "https://coingeek.com/stablecoins-in-2026-rules-came-supply-fell-banks-moved-in/"],
      ["테더, 2026년 3분기 공시", "https://tether.io/news/tether-generates-1-5-billion-in-q3-net-operating-profit-as-reserve-buffer-doubles-to-almost-8-billion/"],
      ["국제결제은행(BIS), 연차 경제보고서 3장 (2026.6)", "https://www.bis.org/publ/arpdf/ar2026e3.htm"],
      ["파이낸셜뉴스, 테라 사태 1심 선고 (2025.12.12)", "https://www.fnnews.com/news/202512120728183524"],
      ["NBC, 테라 사태 손실 추정과 선고 (2025.12.12)", "https://www.nbcnews.com/world/asia/crypto-founder-kwon-sentenced-15-years-prison-40-billion-collapse-rcna248790"],
      ["미국 리치먼드 연방준비은행, 테라USD의 구조와 붕괴 (2022.7)", "https://www.richmondfed.org/publications/research/economic_brief/2022/eb_22-24"],
      ["서클, SVB 예치금 33억 달러 안내 (2023.3.12)", "https://www.circle.com/pressroom/3-3-billion-of-usdc-reserve-risk-removed-dollar-de-peg-closes"],
      ["로이터(킷코 게재), USDC 0.88달러까지 하락 (2023.3.11)", "https://www.kitco.com/news/off-the-wire/2023-03-11/stablecoin-usdc-breaks-dollar-peg-after-revealing-33-bln-silicon"],
      ["포천, 테라 재단의 비트코인 매각 (2022.5.16)", "https://fortune.com/2022/05/16/luna-foundation-guard-dumps-bitcoin-reserves-terra-usd-peg/"],
      ["미국 연방준비제도, SVB 사태와 스테이블코인 (2025.12.17)", "https://www.federalreserve.gov/econres/notes/feds-notes/in-the-shadow-of-bank-run-lessons-from-the-silicon-valley-bank-failure-and-its-impact-on-stablecoins-20251217.html"],
    ],
  },
  {
    t: "한국은행과 예금토큰",
    items: [
      ["머니투데이, 한국은행이 본 일곱 가지 위험 (2025.10.27)", "https://www.mt.co.kr/economy/2025/10/27/2025102714141937218"],
      ["아시아경제, 금융안정보고서 (2026.6.24)", "https://view.asiae.co.kr/article/2026062410193873203"],
      ["테크M, 은행 지분 50%+1 (10.12)", "https://www.techm.kr/news/articleView.html?idxno=156004"],
      ["디지털데일리, 한국은행 국정감사 (10.12)", "https://www.ddaily.co.kr/page/view/2026101215353248266"],
      ["SR타임스, 예금토큰 원장과 국제결제망 (10.12)", "http://www.srtimes.kr/news/articleView.html?idxno=214464"],
      ["데일리안, 프로젝트 한강 1단계 결과 (9.22)", "https://www.dailian.co.kr/news/view/1693440"],
      ["헤럴드경제, 한강 2단계 일정 (12.2)", "https://biz.heraldcorp.com/article/10956357"],
      ["머니투데이, 국고금 예금토큰 시범사업 (3.19)", "https://www.mt.co.kr/economy/2026/03/19/2026031908432579822"],
      ["헤럴드경제, 전기차 충전시설 보조금 시범사업 (7.20)", "https://www.heraldk.com/article/2026072019080834522"],
      ["뉴시스, 서울시·한국은행 협약 (12.8)", "https://newsis.com/view/NISX20261207_0003899285"],
    ],
  },
  {
    t: "금융공기업",
    items: [
      ["네이트 뉴스, 디지털로 바뀐 내 돈의 보호 (12.13)", "https://m.news.nate.com/view/20261213n03364"],
      ["재경일보, 예금보험공사 기자간담회 (12.13)", "https://news.jkn.co.kr/post/1162296"],
      ["MTN, 금융감독원 국정감사 (10.19)", "https://news.mtn.co.kr/news-detail/2026101916282248467"],
      ["이데일리, 예탁결제원 사장 인터뷰 (6.9)", "https://www.edaily.co.kr/News/Read?newsId=05015126645480080"],
      ["서울경제, 예탁결제원 토큰증권 플랫폼 (6.18)", "https://www.sedaily.com/article/20057450"],
      ["주간한국, 금융결제원 예금토큰 인프라 (7.28)", "https://weekly.hankooki.com/news/articleView.html?idxno=7176352"],
      ["SBS Biz, 금융결제원 스테이블코인 시험대 (9.2)", "https://biz.sbs.co.kr/amp/article/20000332376"],
      ["서울경제, 금융결제원 준비자산 검증 특허 (6.19)", "https://www.sedaily.com/article/20057855"],
      ["토큰포스트, 코스콤 상표 출원 (2025.9.17)", "https://www.tokenpost.kr/news/cryptocurrency/286457"],
      ["코스콤, 토큰증권 결제 기술검증 착수 (2025.7)", "https://www.koscom.co.kr/mobile/bbs/B0000064/view.do?nttId=30284&menuNo=400108"],
      ["아주경제, 코스콤 기술검증 시연 (2025.12.3)", "https://www.ajunews.com/view/20251203162438350"],
      ["데일리안(네이트 뉴스 게재), 조폐공사·토스 기술검증 (9.18)", "https://news.nate.com/view/20260918n08380"],
      ["주간한국, 조폐공사 사장 인터뷰 (10.6)", "https://weekly.hankooki.com/news/articleView.html?idxno=7187195"],
      ["주간한국, 기업은행장 간담회 (5.12)", "https://weekly.hankooki.com/news/articleView.html?idxno=7163746"],
      ["S저널, 기업은행 예금토큰 실증 (4.23)", "https://www.s-journal.co.kr/news/articleView.html?idxno=40723"],
      ["이데일리, 기업은행 공통 표준 제안 (11.25)", "https://marketin.edaily.co.kr/News/ReadE?newsId=03814646645649328"],
      ["아시아경제, 주택금융공사 디지털채권 (5.8)", "https://www.asiae.co.kr/article/2026050809172244092"],
      ["한국경제, 디지털채권과 결제 기간 (12.8)", "https://www.hankyung.com/article/2026120873791"],
      ["전자신문, 코인으로 받은 수출대금 (12.3)", "https://www.etnews.com/20261203000143"],
      ["세계일보, 관세청 환치기 적발 (2025.10.1)", "https://www.segye.com/newsView/20251001508987"],
    ],
  },
];

function WrapChapter() {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-brand-dark px-5 py-5 text-on-primary">
        <p className="type-micro-cap text-on-primary/70">처음 질문의 답</p>
        <p className="mt-1.5 type-heading-sm leading-snug [word-break:keep-all]">1코인 = 1원은 발행사 혼자서 유지하는 게 아니에요.</p>
        <p className="mt-2 type-body-md leading-relaxed text-on-primary/90 ko-justify">
          누군가 규칙을 만들어 감독하고, 준비자산을 보관하고, 사고에 대비해야 1코인 = 1원이 유지돼요. 여기에 결제망까지 갖춰져야 돈처럼 쓸 수 있어요. 이 일들을 금융공기업이 나눠 맡거나, 맡으려고 준비하고 있어요. 한국은 지금 누가 무엇을 맡을지 법으로 정하는 중이고, 먼저 시험에 들어간 쪽은 은행의 예금토큰이에요.
        </p>
      </div>

      <Sub>꼭 기억할 숫자</Sub>
      <dl className="divide-y divide-hairline rounded-2xl bg-canvas px-5 shadow-level-1">
        {SHEET.map(([k, v]) => (
          <div key={k} className="py-3 sm:flex sm:items-baseline sm:gap-4">
            <dt className="shrink-0 tabular type-body-md font-extrabold text-primary-text sm:w-36">{k}</dt>
            <dd className="type-body-md text-ink-secondary [word-break:keep-all]">{v}</dd>
          </div>
        ))}
      </dl>

      <Sub>이렇게 쓰면 틀려요</Sub>
      <ul className="space-y-2.5 rounded-2xl bg-canvas px-5 py-5 shadow-level-1">
        {TRAPS.map((t) => {
          const [wrong, right] = t.split(" → ");
          return (
            <li key={t} className="type-body-md [word-break:keep-all]">
              <span className="flex gap-2 text-ink-mute">
                <X className="mt-1 h-4 w-4 shrink-0 text-ruby" strokeWidth={2.6} />
                {wrong}
              </span>
              <span className="mt-0.5 flex gap-2 font-semibold text-ink">
                <Check className="mt-1 h-4 w-4 shrink-0 text-primary" strokeWidth={2.6} />
                {right}
              </span>
            </li>
          );
        })}
      </ul>

      <Sub>앞으로 지켜볼 일정</Sub>
      <div className="rounded-2xl bg-canvas px-5 py-4 shadow-level-1">
        <div className="flex justify-end">
          <Tag kind="outlook" />
        </div>
        <ul className="space-y-2.5">
          {WATCH.map((x) => (
            <li key={x.text}>
              <p className="tabular type-caption font-bold text-primary-text">{x.when}</p>
              <p className="mt-0.5 type-body-md text-ink-secondary [word-break:keep-all]">{x.text}</p>
            </li>
          ))}
        </ul>
      </div>

      <Sub>금콩에서 함께 읽기</Sub>
      <ul className="space-y-2">
        {MORE.map((x) => (
          <li key={x.href}>
            <Link href={x.href} className={cn("flex items-center gap-3 rounded-2xl bg-canvas px-4 py-3 shadow-level-1 hover:bg-ev-written-soft", anim)}>
              <Landmark className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} />
              <span className="min-w-0 flex-1 type-body-md font-semibold text-ink [word-break:keep-all]">{x.label}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-mute" strokeWidth={2.2} />
            </Link>
          </li>
        ))}
      </ul>

      <p className="type-caption text-ink-mute [word-break:keep-all]">
        2026년 12월 18일 기준이에요. 법안은 국회 심사 과정에서 바뀔 수 있어요. 국정감사·공청회·간담회 발언은 언론 보도를 바탕으로 요약했어요. 특정 코인이나 회사를 사고팔라고 권하는 글이 아니에요.
      </p>
      <details className="group rounded-2xl border border-hairline bg-canvas px-4 py-3">
        <summary className="flex cursor-pointer list-none items-center gap-2 type-body-md font-semibold text-ink [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">이 글을 쓰며 확인한 자료</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-ink-mute transition-transform group-open:rotate-180" strokeWidth={2} />
        </summary>
        <div className="mt-3 space-y-3">
          {REFS.map((g) => (
            <div key={g.t}>
              <p className="type-caption font-bold text-ink-secondary">{g.t}</p>
              <ul className="mt-1 space-y-1.5">
                {g.items.map(([t, href]) => (
                  <li key={href} className="type-caption [word-break:keep-all]">
                    <a href={href} target="_blank" rel="noopener noreferrer" className="link">
                      {t}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="type-caption text-ink-mute [word-break:keep-all]">‘나머지 359억 달러’는 위 자료의 숫자로 계산한 값이에요. 코인런 계산기와 이자 계산은 이해를 돕는 가상의 예예요.</p>
        </div>
      </details>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 조립                                                                  */
/* ------------------------------------------------------------------ */

const CHAPTERS: GuideChapter[] = [
  { short: "들어가며", title: "스테이블코인이 뭐길래 뉴스에 자주 나올까?", lead: "값이 안 변하게 만든 코인이에요. 미국은 2027년 1월에 법을 시행하고, 한국의 법안은 국회에서 멈춰 있어요.", bg: "bg-[#f6f4ff]", body: <IntroChapter /> },
  { short: "뜻과 구조", title: "스테이블코인은 어떻게 1원으로 유지될까?", lead: "만 원이 코인이 됐다가 다시 만 원으로 돌아오는 과정을 따라가요.", bg: "bg-[#eef6ff]", body: <WhatChapter /> },
  { short: "시장과 이자", title: "누가 쓰고, 발행사는 어떻게 돈을 벌까?", lead: "시장은 거의 전부 달러 코인이고, 준비자산의 이자는 발행사가 가져가요.", bg: "bg-[#f2fbf5]", body: <MarketChapter /> },
  { short: "위험", title: "스테이블코인 값은 언제 무너질까?", lead: "무너진 테라USD와 흔들린 USDC, 두 사례로 살펴봐요.", bg: "bg-[#fff5f3]", body: <RiskChapter /> },
  { short: "세 가지 돈", title: "스테이블코인·예금토큰·CBDC는 뭐가 다를까?", lead: "겉모습은 비슷해도 돈을 돌려줄 책임이 누구에게 있는지가 달라요.", bg: "bg-[#fff8ec]", body: <ThreeChapter /> },
  { short: "한국의 법안", title: "한국의 법안은 어디까지 왔을까?", lead: "정부안의 핵심 다섯 가지와 의견이 갈리는 쟁점 네 가지.", bg: "bg-[#eef1ff]", body: <LawChapter /> },
  { short: "금공의 역할", title: "금융공기업은 무슨 일을 맡을까?", lead: "다섯 가지 역할을 맡은 기관과, 기관마다 일이 어디까지 진행됐는지 정리했어요.", bg: "bg-[#f4f2ff]", body: <MapChapter /> },
  { short: "논술·면접", title: "논술·면접에서는 어떻게 쓸까?", lead: "답안의 뼈대, 필기 개념, 기관별 질문까지.", bg: "bg-[#eef6ff]", body: <EssayChapter /> },
  { short: "정리", title: "핵심만 다시 정리하면?", lead: "숫자와 일정, 틀리기 쉬운 표현만 다시 봐요.", bg: "bg-[#f2fbf5]", body: <WrapChapter /> },
];

export function StablecoinGuide({ title }: { title: string }) {
  return (
    <GlossLayer>
      <GuideShell
        chapters={CHAPTERS}
        eyebrow="금콩 논술·면접 딥다이브 · 스테이블코인"
        heading={title}
        sub="코인을 전혀 몰라도 괜찮아요. 스테이블코인이 무엇인지부터 한국의 법안, 금융공기업이 맡은 일까지 순서대로 정리했어요."
        mascot={null}
        tabsLabel="스테이블코인 딥다이브 목차"
        cover={<Cover />}
        coverClass="from-[#e4deff]"
      />
    </GlossLayer>
  );
}
