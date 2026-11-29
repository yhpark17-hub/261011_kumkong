"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, Landmark, Play, X } from "lucide-react";
import { cn } from "../../ui";
import { GuideShell, anim, useGuideGo, type GuideChapter } from "./GuideShell";

/**
 * 산업 A-Z 3편 — 석유화학·정유. 같은 내용의 유튜브 영상(금콩 산업 A-Z)과 장 순서를 맞춰, 영상으로 보거나 글로 읽거나 고를 수 있어요.
 * 오프닝 → 원유의 길 → 정유공장 → 석유화학공장 → 울산 60년과 중국 → 올해 성적표·공장 → 금공 노트(영상에 없는 장) → 전망과 정리.
 * 영상은 실제 화면 위주라, 글의 그림은 금콩 그림체로 따로 그렸어요(public/magazine/petro).
 * 금공 노트는 사업재편에 정책금융(산업은행·무역보험공사)이 돈을 대는 방식과 논술·면접 쟁점을 정리해요.
 * 숫자는 2026-11-21 기준으로 원문과 대조한 것만 써요. 읽는 흐름을 끊지 않게 출처는 마지막 장 끝에 접어 둔 목록(REFS)으로 모아요.
 * 사실이 아닌 문장(업계 말·전망·금콩 풀이)만 따로 표시해요. 특정 회사나 주식을 권하지 않아요.
 */

/* 장 번호 */
const CH = { intro: 0, route: 1, refinery: 2, chem: 3, history: 4, now: 5, policy: 6, outlook: 7 } as const;

/* ------------------------------------------------------------------ */
/* 영상 — 유튜브 주소가 있으면 장마다 같은 장면으로 가는 링크가 생겨요            */
/* ------------------------------------------------------------------ */

/** 장 시작 시각(초) — 유튜브 설명란 챕터와 같은 값. 금공 노트는 영상에 없는 장이라 null */
const VIDEO_CHAPTERS: (number | null)[] = [0, 41, 139, 281, 400, 483, null, 640];
const VIDEO_LENGTH = "12:55";

const VideoCtx = createContext<string | null>(null);

const mmss = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const watchUrl = (id: string, t = 0) => `https://www.youtube.com/watch?v=${id}${t > 0 ? `&t=${t}s` : ""}`;

/** 영상에서 이 부분 보기 (영상 주소가 없으면 안 보여요) */
function At({ t, label }: { t: number; label?: string }) {
  const id = useContext(VideoCtx);
  if (!id) return null;
  return (
    <a
      href={watchUrl(id, t)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("inline-flex shrink-0 items-center gap-1 rounded-full bg-[#ffe4e4] px-2.5 py-1 type-caption font-bold text-[#b3261e] hover:bg-[#ffd3d3]", anim)}
    >
      <Play className="h-3 w-3 fill-current" strokeWidth={0} />
      {label ?? "영상"} {mmss(t)}
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* 말풀이 — 점선 밑줄 말을 누르면 아래에 뜻이 떠요                            */
/* ------------------------------------------------------------------ */

const GLOSS = {
  원유: "땅속에서 뽑아낸 그대로의 검고 끈적한 기름이에요. 여러 성분이 섞여 있어서 이대로는 차에도, 공장에도 못 써요.",
  배럴: "원유를 세는 단위예요. 1배럴은 약 159리터로, 2리터 생수병 80병쯤이에요.",
  "호르무즈 해협": "페르시아만에서 바깥 바다로 나가는 좁은 바닷길이에요. 중동 산유국의 원유를 실은 배가 대부분 이 길을 지나요.",
  두바이유: "중동 원유 값의 기준이 되는 시세예요. 한국이 사 오는 원유 값을 볼 때 가장 많이 보는 숫자예요.",
  정유사: "원유를 사 와서 휘발유·경유·항공유 같은 석유제품으로 나눠 파는 회사예요. 한국은 SK에너지·GS칼텍스·에쓰오일·HD현대오일뱅크 네 곳이 대표예요.",
  증류탑: "원유를 끓여 무게(끓는점)에 따라 여러 갈래로 나누는 높은 탑이에요. 가벼운 성분은 위로, 무거운 성분은 아래로 가요.",
  나프타: "원유를 끓일 때 휘발유와 같은 층에서 나오는 가벼운 기름이에요. 주유소가 아니라 석유화학 공장으로 가서 플라스틱의 출발점이 돼요.",
  "고도화 설비": "증류탑 맨 아래 남은 무겁고 싼 기름을 한 번 더 쪼개 휘발유·경유 같은 비싼 기름으로 바꾸는 설비예요. 땅 위의 유전이라는 뜻으로 ‘지상유전’이라고도 불러요.",
  정제마진: "석유제품을 판 값에서 원유값과 운송비 등을 뺀 차이예요. 원유 한 배럴마다 몇 달러가 남는지로 재요. 공장 돌리는 비용을 빼기 전이라 ‘진짜 이익’과는 달라요.",
  영업이익률: "매출 100원 가운데 본업으로 남긴 이익(영업이익)이 몇 원인지예요.",
  손익분기점: "버는 돈과 쓰는 돈이 딱 같아지는 지점이에요. 이보다 위면 이익, 아래면 손해예요. 이 글에서는 ‘본전’이라고 불러요.",
  스프레드: "제품값에서 원료값을 뺀 차이예요. 정유의 정제마진과 같은 생각이에요. 석유화학에서는 에틸렌 값에서 나프타 값을 뺀 차이를 많이 봐요.",
  NCC: "나프타 분해 설비(Naphtha Cracking Center)예요. 나프타를 800도 넘는 열로 달궈 잘게 쪼개 에틸렌 같은 기초 원료를 만들어요.",
  에틸렌: "나프타를 쪼개면 가장 많이 나오는 기초 원료예요. 비닐·용기·파이프의 출발점이라 ‘산업의 쌀’이라고 불러요.",
  합성수지: "플라스틱 원료를 통틀어 부르는 말이에요. 쌀알만 한 알갱이로 만들어 포대에 담아 팔고, 가공 공장이 녹여서 물건을 만들어요.",
  합성섬유: "석유에서 뽑은 원료로 만든 실이에요. 폴리에스터와 나일론이 대표예요.",
  생산능력: "공장을 1년 내내 최대로 돌렸을 때 만들 수 있는 양이에요. 실제로 만든 양(생산량)과는 달라요. 석유화학에서는 에틸렌 톤수로 재요.",
  공급과잉: "만드는 양이 사려는 양보다 많은 상태예요. 값이 떨어지고, 공장을 덜 돌리거나 끄게 돼요.",
  샤힌: "에쓰오일이 울산에 지은 새 석유화학 공장이에요. 아랍어로 ‘매’라는 뜻이에요. 2026년 11월 25일 준공 기념식을 열었고, 2027년 1월부터 차례로 가동할 예정이에요.",
  사업재편: "회사가 공장을 합치거나 줄이고 다른 제품으로 바꾸는 계획이에요. 정부가 승인하면 금융·세금·인허가 지원을 받을 수 있어요.",
  채권금융기관: "그 회사에 돈을 빌려준 은행 같은 금융회사들이에요. 구조조정 때는 이들이 모여 새 돈을 더 빌려줄지, 갚을 날을 미뤄 줄지를 정해요.",
  신규자금: "이미 빌려준 돈과 별도로 새로 빌려주는 돈이에요.",
  영구채: "갚을 날(만기)이 정해져 있지 않거나, 회사가 계속 미룰 수 있는 채권이에요. 조건을 갖추면 회계에서 빚이 아니라 자본으로 잡혀서, 빚을 영구채로 바꾸면 장부의 부채비율이 낮아져요.",
  상환유예: "빌린 돈을 갚기로 한 날을 뒤로 미뤄 주는 거예요. 그동안 회사는 원금을 갚는 대신 그 돈을 공장 정리에 쓸 수 있어요.",
  수입보험: "원유·나프타 같은 원재료를 수입할 때 생기는 위험을 무역보험공사가 대신 져 주는 보험이에요. 은행이 수입 자금을 빌려줬다가 못 받는 손해를 보상하는 것(금융기관용)과, 수입하는 회사가 미리 낸 돈(선급금)을 돌려받지 못하는 손해를 보상하는 것(수입자용)이 있어요.",
  자구노력: "도움을 받기 전에 회사가 스스로 하는 노력이에요. 주주가 돈을 더 넣거나(증자), 자산을 팔거나, 비용을 줄이는 일이에요.",
  유상증자: "회사가 새 주식을 찍어 돈을 받고 파는 거예요. 주주가 회사에 돈을 더 넣는 셈이에요.",
  최고가격제: "정부가 물건값의 상한을 정해 그 이상 받지 못하게 하는 제도예요. 올해 한국은 정유사가 주유소에 넘기는 기름값에 상한을 뒀어요.",
  예비비: "예상하지 못한 지출에 쓰려고 나라 예산에 미리 떼어 둔 돈이에요. 쓸 곳을 미리 정해 두면 ‘목적예비비’라고 해요. 정유사 손실을 메우려고 올해 추가경정예산에 잡은 돈이 목적예비비예요.",
  "공급 충격": "원료나 상품의 공급이 갑자기 크게 바뀌는 일이에요. 갑자기 모자라면(불리한 공급 충격) 값이 오르고 물가 전체로 번지기 쉬워요. 반대로 갑자기 늘어나는 유리한 공급 충격도 있어요.",
  "죄수의 딜레마": "모두 협력하면 다 같이 낫지만, 각자는 협력하지 않는 편이 유리해서 결국 모두 손해를 보는 상황이에요. 게임이론의 대표 예예요.",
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

type Kind = "view" | "industry" | "outlook";

const KIND: Record<Kind, { label: string; cls: string }> = {
  view: { label: "금콩 풀이", cls: "bg-[#ffe6cc] text-[#9a4a0b]" },
  industry: { label: "업계 말", cls: "bg-[#e3ecff] text-[#1d4f9a]" },
  outlook: { label: "전망", cls: "bg-[#e3f5ea] text-[#1d6e43]" },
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
  return <mark className="rounded-[2px] bg-[linear-gradient(transparent_58%,#ffe58a_58%)] font-bold text-ink [box-decoration-break:clone]">{children}</mark>;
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

/** 장 안의 소제목 — 영상 같은 장면 링크와 함께 */
function Sub({ children, t, id }: { children: ReactNode; t?: number; id?: string }) {
  return (
    <div id={id} className="flex scroll-mt-36 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-hairline pt-6">
      <h3 className="type-heading-md text-ink [word-break:keep-all]">{children}</h3>
      {t != null && <At t={t} />}
    </div>
  );
}

/** 장 안에서 소제목으로 바로 가기 */
function Jumps({ items }: { items: { id: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((x) => (
        <button
          key={x.id}
          type="button"
          onClick={() => document.getElementById(x.id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
          className={cn("inline-flex items-center gap-1 rounded-full bg-canvas px-3 py-1.5 type-caption font-semibold text-ink shadow-level-1 hover:bg-ev-written-soft", anim)}
        >
          {x.label}
        </button>
      ))}
    </div>
  );
}

/** 사실과 섞이지 않게 — 금콩 풀이·업계 말·전망 칸 */
function Note({ children, title, kind = "view" }: { children: ReactNode; title?: string; kind?: Kind }) {
  const tone = kind === "view" ? "bg-[#fff4e8] text-[#5f3006]" : kind === "industry" ? "bg-[#eef3ff] text-[#173f7a]" : "bg-[#eaf7ef] text-[#174f31]";
  return (
    <aside className={cn("rounded-2xl px-4 py-3.5", tone)}>
      <div className="flex items-center justify-between gap-2">
        <p className="type-body-md font-bold [word-break:keep-all]">{title ?? "쉽게 말하면"}</p>
        <Tag kind={kind} />
      </div>
      <div className="mt-1.5 space-y-1.5 type-body-md leading-relaxed ko-justify">{children}</div>
    </aside>
  );
}

/** 이걸 알면 뉴스가 이렇게 읽혀요 (헤드라인은 이해를 돕는 예시) */
function News({ headline, children }: { headline: string; children: ReactNode }) {
  return (
    <aside className="rounded-2xl border-2 border-brand-dark/15 bg-canvas px-4 py-3.5">
      <p className="flex items-center gap-1.5 type-caption font-bold text-primary-text">
        <BookOpen className="h-3.5 w-3.5" strokeWidth={2.2} />
        이제 이 뉴스가 이렇게 읽혀요
        <span className="font-medium text-ink-mute">· 예시 제목</span>
      </p>
      <p className="mt-1.5 type-body-md font-bold text-ink [word-break:keep-all]">“{headline}”</p>
      <p className="mt-1 type-body-md leading-relaxed text-ink-secondary ko-justify">{children}</p>
    </aside>
  );
}

/** 장면 그림 — 영상이 실제 화면 위주라 글에는 금콩 그림체로 따로 그렸어요 */
function Pic({ src, alt }: { src: string; alt: string }) {
  return (
    <figure className="overflow-hidden rounded-2xl bg-canvas shadow-level-1">
      {/* eslint-disable-next-line @next/next/no-img-element -- 금콩 장면 그림 (public/magazine/petro) */}
      <img src={`/magazine/petro/${src}.webp`} width={1200} height={675} alt={alt} loading="lazy" decoding="async" className="block h-auto w-full" />
    </figure>
  );
}

/** 막대 — 값은 항상 글자로 함께 (막대는 0에서 시작, 마이너스는 루비로 왼쪽에 짧게) */
function Bars({ title, rows, max, note }: { title: string; rows: { k: string; v: number; show: string; hi?: boolean }[]; max: number; note?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
      <p className="type-body-md font-bold text-ink [word-break:keep-all]">{title}</p>
      <div className="mt-2.5 space-y-2">
        {rows.map((x) => (
          <div key={x.k}>
            <div className="flex items-baseline justify-between gap-2 type-caption text-ink-secondary">
              <span className="[word-break:keep-all]">{x.k}</span>
              <span className={cn("tabular font-semibold", x.v < 0 ? "text-ruby" : "text-ink")}>{x.show}</span>
            </div>
            <div className="mt-0.5 h-2.5">
              {x.v < 0 ? (
                <div className="h-full rounded-r bg-ruby/70" style={{ width: `${Math.max(1.5, (-x.v / max) * 100)}%` }} />
              ) : (
                <div className={cn("h-full rounded-r", x.hi ? "bg-primary" : "bg-primary/35")} style={{ width: `${Math.max(1.5, (x.v / max) * 100)}%` }} />
              )}
            </div>
          </div>
        ))}
      </div>
      {note && <p className="mt-2.5 type-caption text-ink-mute [word-break:keep-all]">{note}</p>}
    </div>
  );
}

/** 장 끝 한 줄 */
function Remember({ children }: { children: ReactNode }) {
  return (
    <aside className="rounded-2xl bg-brand-dark px-5 py-4 text-on-primary">
      <p className="type-micro-cap text-on-primary/70">이 장을 한 줄로</p>
      <p className="mt-1 type-heading-sm [word-break:keep-all]">{children}</p>
    </aside>
  );
}

/** 다음 장으로 */
function NextUp({ to, children }: { to: number; children: ReactNode }) {
  const go = useGuideGo();
  return (
    <button type="button" onClick={() => go(to, true)} className={cn("flex w-full items-center justify-between gap-3 rounded-2xl bg-brand-dark px-4 py-3.5 text-left text-on-primary shadow-level-1", anim)}>
      <span>
        <span className="block type-caption text-on-primary/70">다음 장</span>
        <span className="block type-body-md font-bold [word-break:keep-all]">{children}</span>
      </span>
      <ArrowRight className="h-5 w-5 shrink-0" strokeWidth={2.2} />
    </button>
  );
}

/** 숫자 칸 (2~3개 나란히) */
function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
      <p className="type-caption font-semibold text-ink-mute [word-break:keep-all]">{label}</p>
      <p className="mt-1 tabular text-[24px] leading-tight font-extrabold tracking-[-0.02em] text-ink">{value}</p>
      {sub && <p className="mt-0.5 type-caption text-ink-secondary [word-break:keep-all]">{sub}</p>}
    </div>
  );
}

/** 여기까지 세 줄 */
function Three({ title = "여기까지 세 줄로", items }: { title?: string; items: ReactNode[] }) {
  return (
    <aside className="rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
      <p className="type-micro-cap text-primary-text">{title}</p>
      <ol className="mt-2 space-y-1.5">
        {items.map((x, i) => (
          <li key={i} className="flex gap-2.5 type-body-md text-ink [word-break:keep-all]">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ev-written-soft tabular type-caption font-bold text-primary-text">{i + 1}</span>
            <span>{x}</span>
          </li>
        ))}
      </ol>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* 표지 — 영상으로 볼까, 글로 읽을까                                       */
/* ------------------------------------------------------------------ */

const OUTLINE = [
  { title: "오프닝 · 같은 원유 한 방울", hint: "휘발유와 비닐봉투, 기름 안 나는 나라의 수출 4위" },
  { title: "원유의 길 · 소 한 마리와 유조선", hint: "호르무즈가 막히면 내 주유소까지" },
  { title: "정유공장 · 증류탑과 정제마진", hint: "다섯 갈래로 나누고, ‘차이’로 벌어요" },
  { title: "석유화학공장 · 나프타에서 비닐까지", hint: "쓰레기봉투에 구매 제한이 붙은 이유" },
  { title: "역사 · 울산 60년과 중국", hint: "최고의 손님이 경쟁자가 되기까지" },
  { title: "올해 · 정반대 성적표", hint: "정유는 석 달 4조, 석유화학은 적자와 공장 끄기" },
  { title: "금공 노트 · 사업재편과 정책금융", hint: "영상에 없는 장 · 산은과 무보가 돈을 대는 방식, 논술 쟁점" },
  { title: "전망과 정리 · 석유는 끝날까", hint: "태우는 석유와 만드는 석유, 뉴스 읽는 다섯 줄" },
];

function Cover() {
  const id = useContext(VideoCtx);
  const go = useGuideGo();
  const thumb = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- 글 표지 그림 (public/magazine/petro) */}
      <img src="/magazine/petro/video-thumb.webp" width={1280} height={720} alt="표지 — 산유국도 아닌데 기름을 판다? 원유 방울에서 주유기와 비닐봉투가 나오는 그림" className="block h-auto w-full" />
      <span aria-hidden className="absolute inset-0 bg-linear-to-t from-[#0b1030]/45 via-transparent to-transparent" />
      {id && <span className="absolute bottom-3 left-3 rounded-md bg-[#0b1030]/80 px-2 py-0.5 tabular type-caption font-bold text-on-primary">{VIDEO_LENGTH}</span>}
    </>
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-[1.35fr_1fr]">
        {id ? (
          <a href={watchUrl(id)} target="_blank" rel="noopener noreferrer" aria-label="유튜브에서 영상 보기 (새 창)" className="group relative block overflow-hidden rounded-3xl shadow-level-2">
            {thumb}
            <span className={cn("absolute right-3 bottom-3 inline-flex h-12 w-[4.5rem] items-center justify-center rounded-2xl bg-[#ff0033] text-on-primary shadow-level-2 group-hover:scale-105 md:right-4 md:bottom-4 md:h-16 md:w-24", anim)}>
              <Play className="ml-1 h-6 w-6 fill-current md:h-8 md:w-8" strokeWidth={0} />
            </span>
          </a>
        ) : (
          <div className="relative overflow-hidden rounded-3xl shadow-level-2">
            {thumb}
            <span className="absolute inset-x-0 bottom-0 flex justify-center pb-3">
              <span className="rounded-full bg-canvas/95 px-3.5 py-1.5 type-caption font-bold text-ink shadow-level-1">영상은 곧 공개돼요 · 아래에서 글로 먼저 읽어요</span>
            </span>
          </div>
        )}
        <div className="flex flex-col gap-2.5">
          <p className="type-body-md text-ink-secondary ko-justify">같은 이야기를 영상과 글로 준비했어요. 글에는 금융공기업 준비생을 위한 ‘금공 노트’ 장을 하나 더 넣었어요.</p>
          {id ? (
            <a href={watchUrl(id)} target="_blank" rel="noopener noreferrer" className={cn("flex items-center gap-3 rounded-2xl bg-[#ff0033] px-4 py-3.5 text-on-primary shadow-level-1 hover:brightness-105", anim)}>
              <Play className="h-6 w-6 shrink-0 fill-current" strokeWidth={0} />
              <span className="min-w-0 flex-1">
                <span className="block type-body-md font-bold">영상으로 보기</span>
                <span className="block type-caption text-on-primary/85">{VIDEO_LENGTH} · 실제 현장 화면과 나레이션 · 유튜브</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.2} />
            </a>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl bg-canvas-soft px-4 py-3.5 text-ink-mute">
              <Play className="h-6 w-6 shrink-0" strokeWidth={2} />
              <span className="min-w-0 flex-1">
                <span className="block type-body-md font-bold">영상으로 보기</span>
                <span className="block type-caption">곧 유튜브에 올라와요</span>
              </span>
            </div>
          )}
          <button type="button" onClick={() => go(CH.intro, true)} className={cn("flex items-center gap-3 rounded-2xl bg-brand-dark px-4 py-3.5 text-left text-on-primary shadow-level-1", anim)}>
            <BookOpen className="h-6 w-6 shrink-0" strokeWidth={2} />
            <span className="min-w-0 flex-1">
              <span className="block type-body-md font-bold">글로 읽기</span>
              <span className="block type-caption text-on-primary/80">약 25분 · 영상에 없는 금공 노트까지</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          </button>
          <button type="button" onClick={() => go(CH.policy, true)} className={cn("flex items-center gap-3 rounded-2xl bg-canvas px-4 py-3 text-left text-ink shadow-level-1 hover:bg-ev-written-soft", anim)}>
            <Landmark className="h-5 w-5 shrink-0 text-primary" strokeWidth={2} />
            <span className="min-w-0 flex-1">
              <span className="block type-body-md font-bold">금공 노트로 바로 가기</span>
              <span className="block type-caption text-ink-mute">사업재편과 정책금융 · 논술·면접 쟁점</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-mute" strokeWidth={2.2} />
          </button>
          <p className="type-caption text-ink-mute [word-break:keep-all]">영상과 글은 같은 순서로 이어져요. 글을 읽다가 소제목 옆 ▶ 버튼을 누르면 영상의 같은 장면으로 가요.</p>
        </div>
      </div>

      <div className="rounded-3xl bg-canvas/90 p-4 shadow-level-1 backdrop-blur sm:p-5">
        <p className="type-heading-sm text-ink">목차 — 원유 한 방울을 따라가면 석유화학이 보여요</p>
        <ol className="mt-3 divide-y divide-hairline">
          {OUTLINE.map((x, i) => {
            const t = VIDEO_CHAPTERS[i];
            return (
              <li key={x.title} className="flex items-center gap-3 py-2.5">
                <button type="button" onClick={() => go(i, true)} className="group flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className={cn("inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full tabular type-caption font-bold group-hover:bg-ev-written-soft", i === CH.policy ? "bg-brand-dark text-on-primary" : "bg-canvas-soft text-ink")}>{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block type-body-md font-semibold text-ink [word-break:keep-all] group-hover:text-primary-text">{x.title}</span>
                    <span className="block type-caption text-ink-mute [word-break:keep-all]">{x.hint}</span>
                  </span>
                </button>
                {t != null && <At t={t} label="" />}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="rounded-2xl bg-canvas/70 px-4 py-3 type-caption text-ink-secondary">
        <p className="[word-break:keep-all]">
          <span className="border-b border-dashed border-primary/70">점선 밑줄</span>이 있는 말은 누르면 뜻이 나와요. 숫자는 정부·협회·회사 발표, 국제기구와 시장조사 기관 자료, 언론 보도로 확인했고, 확인한 자료는 마지막 장 끝에 모아 뒀어요. 사실이 아닌 문장은 아래 셋으로 따로 표시했어요. 2026년 11월 29일 기준이에요.
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {(Object.keys(KIND) as Kind[]).map((k) => (
            <Tag key={k} kind={k} />
          ))}
        </div>
        <p className="mt-1.5 [word-break:keep-all]">
          특정 회사나 주식을 사고팔라고 권하는 글이 아니에요. 영상은 실제 현장 화면 위주로 만들었고, 글의 그림은 금콩이 이 글을 위해 따로 그린 장면 그림이에요(AI 도구로 그렸어요).
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 0. 오프닝 — 같은 원유 한 방울                                           */
/* ------------------------------------------------------------------ */

function IntroChapter() {
  const go = useGuideGo();
  return (
    <div className="space-y-5">
      <Pic src="two-ways" alt="검은 원유 방울 하나에서 빛줄기가 두 갈래로 나뉘어, 한쪽은 주유기와 자동차로, 다른 쪽은 비닐봉투·생수병·옷으로 이어지는 그림" />
      <P>
        주유소에서 넣는 휘발유와 마트 계산대에서 받는 비닐봉투는 생김새도 쓰임새도 전혀 달라 보여요. 그런데 둘은 같은 <W k="원유" /> 한 방울에서 출발해요. 원유를 끓여 나누면 휘발유가 나오고, 휘발유와 같은 층에서 나온 다른 기름이 한 번 더 쪼개져 비닐이 되거든요.
      </P>
      <P>
        여기에는 이상한 점이 하나 있어요. 한국 땅에서는 원유가 한 방울도 나지 않아서, 쓰는 원유를 전부 배에 실어 사 와요. 그런데 지난해(2025년) 한국의 수출 품목 <B>4위</B>가 휘발유·경유 같은 석유제품이었어요. 금액으로는 <B>약 455억 달러</B>, 전체 수출의 <B>약 6%</B>예요. 수출 100원어치 가운데 6원이 기름이었던 셈이에요.
      </P>
      <So>원유를 전부 사 오는 나라가 기름을 파는 나라이기도 해요. 그 비결은 원유가 지나가는 길 위에 있어요.</So>

      <div className="rounded-2xl bg-brand-dark px-5 py-5 text-on-primary">
        <p className="type-micro-cap text-on-primary/70">오늘의 질문</p>
        <p className="mt-1.5 type-heading-sm leading-snug [word-break:keep-all]">기름 한 방울 안 나는 한국은 어떻게 기름을 팔아 돈을 벌까요? 그리고 같은 원유에서 나온 휘발유와 비닐은 왜 올해 정반대의 성적을 냈을까요?</p>
      </div>
      <P>
        이 글은 원유가 한국에 도착해 휘발유와 비닐이 되기까지의 길을 차례로 따라가요. 정유공장과 석유화학 공장에서 각각 무슨 일이 일어나고 누가 어떻게 돈을 버는지 본 뒤, 울산에서 시작된 60년의 역사와 올해의 성적표를 살펴봐요.
      </P>
      <P>
        금융공기업을 준비하는 분들을 위해 영상에는 없는 장도 하나 넣었어요. 공장을 줄이는 석유화학 구조조정에 산업은행과 무역보험공사 같은 <M>정책금융기관이 어떤 방식으로 돈을 대는지</M>, 그리고 논술과 면접에서 어떤 쟁점으로 이어지는지 정리한 ‘금공 노트’예요.
      </P>
      <ol className="space-y-2">
        {[
          { to: CH.route, q: "원유는 어떻게 한국까지 오고, 어디서 휘발유가 될까" },
          { to: CH.chem, q: "같은 원유가 어떻게 비닐봉투가 될까" },
          { to: CH.now, q: "올해 정유와 석유화학은 왜 정반대였을까" },
          { to: CH.policy, q: "금공 노트 — 정책금융은 이 구조조정에서 무슨 일을 할까" },
          { to: CH.outlook, q: "전기차 시대, 석유는 끝날까" },
        ].map((x, i) => (
          <li key={x.q}>
            <button type="button" onClick={() => go(x.to, true)} className={cn("flex w-full items-center gap-3 rounded-2xl bg-canvas px-4 py-3 text-left shadow-level-1 hover:bg-ev-written-soft", anim)}>
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-dark tabular type-caption font-bold text-on-primary">{i + 1}</span>
              <span className="min-w-0 flex-1 type-body-md font-semibold text-ink [word-break:keep-all]">{x.q}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-ink-mute" strokeWidth={2.2} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1. 원유의 길 — 소 한 마리, 유조선, 좁은 바닷길                            */
/* ------------------------------------------------------------------ */

function RouteChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            원유는 그대로는 못 써요. 소 한 마리처럼 <B>나누고 손질해야</B> 돈이 돼요.
          </>,
          <>
            한국은 하루 <B>282만 배럴</B>을 사 오고, 그 가운데 열에 일곱이 <B>중동산</B>이에요.
          </>,
          <>
            바닷길이 막히자 두바이유가 <B>두 배</B>가 됐고, 국제 값은 보통 <B>2~3주</B> 뒤 주유소로 와요.
          </>,
        ]}
      />
      <Sub t={41}>원유는 그대로는 못 써요</Sub>
      <Pic src="butcher-poster" alt="정육점 벽에 소의 부위를 색으로 나눈 그림과, 층마다 색이 다른 증류탑 그림이 나란히 걸려 있는 모습" />
      <P>
        땅에서 막 뽑아 올린 원유는 검고 끈적한 기름이에요. 여러 성분이 뒤섞여 있어서 이대로는 차에 넣을 수도, 비닐을 만들 수도 없어요.
      </P>
      <P>
        원유는 소 한 마리와 비슷해요. 정육점은 소를 통째로 팔지 않고 등심·안심·갈비로 나눠서 제값을 받아요. 원유도 마찬가지로 쓰임새에 따라 <M>나누고 손질해야</M> 비로소 돈이 돼요. 그 나누는 일을 하는 곳이 다음 장에서 볼 정유공장이에요.
      </P>

      <Sub t={62}>배 한 척이 하루치도 안 돼요</Sub>
      <Pic src="tanker-sea" alt="잔잔한 바다 위에 아주 길고 납작한 초대형 유조선이 떠 있고, 앞쪽에 원유를 내리는 주황색 부표가 보이는 그림" />
      <P>
        한국 땅에서는 원유가 나지 않으니 바다 건너에서 사 와야 해요. 이때 쓰는 배가 초대형 유조선이에요. 길이가 약 <B>330m</B>로, 축구장 세 개를 이어 붙인 것보다 길어요. 이 배 한 척에 원유 약 <B>200만 <W k="배럴" /></B>이 실려요. 1배럴이 약 159리터이니, 리터로 바꾸면 3억 리터가 넘는 양이에요.
      </P>
      <P>
        그런데 한국이 지난해 하루 평균 들여온 원유는 <B>282만 배럴</B>이었어요. 그 큰 배 한 척이 한국의 하루치에도 못 미치는 거예요.
      </P>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Stat label="초대형 유조선 한 척" value="약 200만 배럴" sub="길이 약 330m" />
        <Stat label="한국이 하루에 사 온 원유" value="282만 배럴" sub="2025년 하루 평균" />
      </div>

      <Sub t={90}>열 통 중 일곱 통은 중동에서, 좁은 바닷길로</Sub>
      <Pic src="hormuz" alt="먹구름이 낮게 깔린 좁은 해협을 유조선 여러 척이 줄지어 지나는 그림" />
      <P>
        이 배들은 대부분 중동에서 와요. 지난해 한국이 사 온 원유의 <B>69.1%</B>, 열 통 가운데 일곱 통이 중동산이었어요. 그리고 중동의 원유는 대부분 <W k="호르무즈 해협" />이라는 좁은 바닷길을 지나 바깥 바다로 나와요. 이 길이 막히면 한국으로 오는 원유도 함께 막히는 구조예요.
      </P>
      <P>
        올해 이 길이 실제로 흔들렸어요. 2월 28일 미국과 이스라엘이 이란을 공습했고, 3월 초부터 해협을 지나는 뱃길에 큰 차질이 생겼어요. 중동 원유 값의 기준인 <W k="두바이유" />는 공습 전 석 달(2025년 12월~2026년 2월) 평균이 배럴당 <B>약 64달러</B>였는데, 3월 평균은 <B>128.5달러</B>로 <M>두 배</M>가 됐어요.
      </P>
      <Bars
        title="두바이유 값 (배럴당 평균)"
        max={128.5}
        rows={[
          { k: "공습 전 석 달 (2025.12~2026.2)", v: 64, show: "약 64달러" },
          { k: "2026년 3월", v: 128.5, show: "128.5달러", hi: true },
        ]}
      />

      <Sub t={125}>국제 값이 오르면 2~3주 뒤 내 주유소로</Sub>
      <P>
        국내 기름값은 원유값을 그대로 따라가지 않아요. 아시아 석유제품 거래의 기준인 <B>싱가포르 석유제품 값</B>을 따라가요. 업계 설명으로는 국제 값이 오르면 보통 <B>2~3주</B> 뒤에 주유소 가격표가 바뀌어요. 중동의 뉴스가 몇 주 뒤 내 지갑으로 이어지는 길이에요.
      </P>
      <Note title="금공 준비생이라면 · 공급 충격의 교과서 같은 예">
        <p>
          이 흐름은 경제 논술에 자주 나오는 <W k="공급 충격" />을 실제 숫자로 보여 줘요. 원유 값이 오르면 기름값과 물가가 오르고, 같은 양의 원유를 사려고 더 많은 달러가 나가니 무역수지와 환율에도 부담이 돼요.
        </p>
        <p>‘두바이유 두 배’라는 숫자 하나에서 물가·환율·무역수지로 이어지는 연결고리를 그릴 수 있으면, 답안의 뼈대가 생겨요.</p>
      </Note>
      <News headline="중동 정세 불안에 두바이유 급등">한국이 사 오는 원유의 열에 일곱이 그 지역에서 와요. 국제 석유제품 값까지 오르면 보통 2~3주 뒤 주유소 가격표가 바뀔 수 있다는 뜻이에요.</News>
      <Remember>원유는 나눠야 돈이 되고, 한국은 그 원유를 열에 일곱 중동에서 좁은 바닷길로 사 와요.</Remember>
      <NextUp to={CH.refinery}>정유공장 · 다섯 갈래로 나누기</NextUp>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 2. 정유공장 — 증류탑, 고도화 설비, 정제마진                               */
/* ------------------------------------------------------------------ */

/** 증류탑 한 개 — 위에서부터 다섯 갈래 */
const TOWER = [
  { k: "가스", v: "가장 가벼워요 · 연료로 써요", c: "bg-[#e9edff]" },
  { k: "휘발유 · 나프타", v: "휘발유는 주유소로, 나프타는 석유화학 공장으로", c: "bg-[#dfe5ff]", hi: true },
  { k: "등유 · 항공유", v: "난방과 비행기로", c: "bg-[#d3dbff]" },
  { k: "경유", v: "트럭과 배로 · 수출 1등", c: "bg-[#c4cdfb]" },
  { k: "찌꺼기 기름", v: "가장 무겁고 싸요 · 다시 쪼개면 돈이 돼요", c: "bg-[#b3bdf3]" },
];

function Tower() {
  return (
    <div className="rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
      <p className="type-body-md font-bold text-ink [word-break:keep-all]">증류탑 하나에서 나오는 다섯 갈래</p>
      <p className="type-caption text-ink-mute">위일수록 가볍고, 아래일수록 무거워요</p>
      <div className="mt-2.5 flex gap-2.5">
        <span aria-hidden className="w-1.5 shrink-0 rounded-full bg-linear-to-b from-[#dfe5ff] to-[#7f8ee0]" />
        <ol className="flex-1 space-y-1.5">
          {TOWER.map((x) => (
            <li key={x.k} className={cn("rounded-xl px-3.5 py-2.5", x.c)}>
              <p className={cn("type-body-md font-bold [word-break:keep-all]", x.hi ? "text-primary-text" : "text-ink")}>{x.k}</p>
              <p className="type-caption text-ink-secondary [word-break:keep-all]">{x.v}</p>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-2.5 type-caption text-ink-mute [word-break:keep-all]">원유를 약 350도로 끓여 탑에 넣으면, 가벼운 성분은 위로 오르고 무거운 성분은 아래에 남아요.</p>
    </div>
  );
}

function RefineryChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            증류탑 하나에서 <B>다섯 갈래</B>가 한꺼번에 나와요. 골라 만들 수 없으니 남는 기름은 수출해요.
          </>,
          <>
            찌꺼기 기름을 다시 쪼개는 <B>고도화 설비</B>가 ‘기름 안 나는 나라가 기름을 파는’ 비결이에요.
          </>,
          <>
            정유사는 <B>차이(정제마진)</B>로 벌어요. 평소엔 100원어치 팔아 <B>1.7원</B>이 남는 얇은 장사예요.
          </>,
        ]}
      />
      <Sub t={139}>바닷가의 파이프 숲</Sub>
      <Pic src="refinery-night" alt="바닷가를 따라 은빛 탑과 파이프, 둥근 저장 탱크가 숲처럼 늘어선 정유공장 그림" />
      <P>
        바다를 건너온 원유가 도착하는 곳은 바닷가의 정유공장이에요. 가 보면 건물 대신 은빛 파이프가 숲처럼 펼쳐져 있어요. 울산의 한 정유·석유화학 단지는 2022년 보도 기준으로 <B>여의도의 3배</B> 넓이예요. 이런 공장을 돌리며 원유를 사 와서 석유제품으로 나눠 파는 회사를 <W k="정유사" />라고 해요.
      </P>

      <Sub t={155}>증류탑 — 탑 하나에서 다섯 가지</Sub>
      <P>
        원유를 나누는 핵심 설비는 <W k="증류탑" />이에요. 원유를 약 <B>350도</B>로 끓여 높은 탑에 넣으면, 가벼운 성분은 위로 올라가고 무거운 성분은 아래에 남아요. 그러면 위에서부터 가스, 휘발유와 <W k="나프타" />, 등유와 항공유, 경유가 차례로 나오고, 맨 아래에는 끈적한 찌꺼기 기름이 남아요.
      </P>
      <Tower />
      <P>
        그럼 휘발유만 골라서 만들 수는 없을까요? 안 돼요. 등심만 있는 소가 없듯, 원유를 끓이면 다섯 가지가 <M>한꺼번에</M> 나와요. 그래서 한국은 국내에서 다 쓰지 못하고 남는 기름을 외국에 팔아요.
      </P>
      <P>
        지난해 정유사 네 곳이 수출한 기름 가운데 1등은 트럭과 배가 쓰는 <B>경유</B>였어요. 물량으로 <B>42%</B>예요. 휘발유가 22%, 항공유가 18%로 뒤를 이었어요.
      </P>
      <Bars
        title="정유 4사가 수출한 기름 (2025년, 물량 비중)"
        max={42}
        rows={[
          { k: "경유", v: 42, show: "42%", hi: true },
          { k: "휘발유", v: 22, show: "22%" },
          { k: "항공유", v: 18, show: "18%" },
        ]}
        note="나프타 등 나머지 품목은 뺐어요."
      />

      <Sub t={200}>찌꺼기 기름을 다시 쪼개는 ‘지상유전’</Sub>
      <Pic src="upgrade" alt="검은 기름이 들어가는 투명한 기계 안에서 불빛이 일고, 반대편으로 금빛 기름이 나와 작은 통들에 담기는 그림" />
      <P>
        탑 맨 아래에 남은 찌꺼기 기름은 원유보다도 싸게 팔려요. 그래서 정유사들은 이 기름을 한 번 더 쪼개 비싼 휘발유와 경유로 바꾸는 <W k="고도화 설비" />를 지었어요. 땅 위에 유전을 만든 것과 같다고 해서 ‘지상유전’이라고도 불러요.
      </P>
      <P>
        이렇게 나누고 다시 쪼개 판 덕분에, 지난해 정유사 네 곳은 원유를 사 오는 데 <B>684억 달러</B>를 쓰고 기름을 <B>407억 달러</B>어치 수출했어요. 원유를 사 온 값의 약 <B>60%</B>만큼을 수출로 다시 벌어들인 셈이에요. 수출액은 판 금액(매출)이라 그대로 이익은 아니에요.
      </P>
      <div className="grid gap-2.5 sm:grid-cols-3">
        <Stat label="원유를 사 온 값" value="684억 달러" sub="정유 4사 · 2025년" />
        <Stat label="기름을 수출한 금액" value="407억 달러" sub="정유 4사 · 2025년" />
        <Stat label="사 온 값 대비 수출액" value="약 60%" sub="금액 기준 · 매출이지 이익은 아니에요" />
      </div>
      <So>기름 안 나는 나라가 기름을 파는 비결은 ‘나누고, 다시 쪼개서, 남는 것을 파는 것’이에요.</So>

      <Sub t={237}>정유사는 ‘차이’로 벌어요 — 정제마진</Sub>
      <Pic src="margin" alt="정유공장 앞 탁자 위 저울에 한쪽은 검은 원유 통, 다른 쪽은 알록달록한 석유제품 통이 올라 있고, 그 사이에 금화가 쌓여 있는 그림" />
      <P>
        정유사가 돈을 버는 방식은 의외로 단순해요. 원유를 사 온 값과 나눠서 판 기름 값의 차이가 이익의 바탕이 돼요. 이 차이를 <W k="정제마진" />이라고 하고, 원유 한 배럴마다 몇 달러가 남는지로 재요. 여기서 공장을 돌리는 비용까지 빼야 정유사의 진짜 이익이 나와요.
      </P>
      <P>
        그런데 이 차이는 생각보다 얇아요. 대한석유협회 집계로 2007년부터 2022년까지 정유사업의 평균 <W k="영업이익률" />은 <B>1.7%</B>였어요. 100원어치를 팔면 1.7원이 남았다는 뜻이에요. 협회가 견준 같은 기간 국내 40대 제조업 평균은 <B>6.3%</B>였어요.
      </P>
      <Bars
        title="100원어치 팔아 남긴 이익 (2007~2022년 평균, 대한석유협회)"
        max={6.3}
        rows={[
          { k: "정유사업", v: 1.7, show: "1.7원", hi: true },
          { k: "국내 40대 제조업 평균", v: 6.3, show: "6.3원" },
        ]}
      />
      <P>
        업계에서는 정제마진이 배럴당 <B>4~5달러</B>쯤이면 본전(<W k="손익분기점" />)으로 봐요. 1배럴이 약 159리터이니, 5달러를 리터로 바꾸면 약 <B>42원</B>이에요. 정제마진이 이보다 높으면 남고, 낮으면 손해예요.
      </P>
      <Note title="금공 준비생이라면 · 값보다 ‘차이’를 봐요">
        <p>
          정제마진은 ‘제품값 − 원료값’이라는 점에서 석유화학의 <W k="스프레드" />와 같은 생각이에요. 원료값과 제품값이 함께 움직이는 산업에서는 값 자체보다 두 값의 차이가 이익을 정해요.
        </p>
        <p>기업 분석 질문에서 ‘유가가 오르면 정유사에 좋은가?’를 받으면, 유가가 아니라 정제마진을 먼저 본다고 답하는 것이 한 단계 깊은 답이에요.</p>
      </Note>
      <News headline="정제마진 배럴당 10달러 회복">원유 한 배럴을 나눠 팔아 남는 차이가 본전(4~5달러)의 두 배쯤이 됐다는 뜻이에요. 정유사 실적이 좋아질 신호로 읽혀요.</News>
      <Remember>증류탑 하나에서 다섯 가지가 한꺼번에. 남는 기름은 수출하고, 이익은 ‘차이’인 정제마진에서 나와요.</Remember>
      <NextUp to={CH.chem}>석유화학공장 · 나프타에서 비닐까지</NextUp>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 3. 석유화학공장 — 나프타, NCC, 에틸렌, 알갱이                            */
/* ------------------------------------------------------------------ */

function ChemChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            나프타를 <B>800도</B> 넘게 달궈 쪼개면(NCC) ‘산업의 쌀’ <B>에틸렌</B>이 나와요.
          </>,
          <>
            한국은 나프타의 <B>45%</B>를 사 와요. 바닷길이 막히자 플라스틱 원료 값이 톤당 <B>157만 → 230만 원</B> 넘게 뛰었어요.
          </>,
          <>
            에틸렌을 이어 붙인 알갱이가 비닐·병·옷이 돼요. 세계 섬유의 <B>약 69%</B>가 합성섬유예요.
          </>,
        ]}
      />
      <Sub t={281}>쓰레기봉투에 구매 제한이 붙은 이유</Sub>
      <Pic src="trash-bag" alt="마트의 쓰레기봉투 진열대 앞에서 장바구니를 든 아이가 걱정스러운 얼굴로 서 있는 그림" />
      <P>
        올봄 일부 판매처의 쓰레기봉투(종량제봉투) 칸에 <B>1인당 구매 제한</B> 안내가 붙었어요. 늘 사던 비닐봉투가 왜 갑자기 귀해졌을까요? 답은 중동의 좁은 바닷길, 그리고 주유소로 가지 않는 기름에 있어요.
      </P>

      <Sub t={298}>주유소로 가지 않는 기름, 나프타</Sub>
      <P>
        앞 장의 증류탑에서 휘발유와 같은 층으로 나온 <W k="나프타" />를 떠올려 보세요. 나프타는 휘발유와 비슷한 가벼운 기름이지만, 주유소가 아니라 석유화학 공장으로 가요. 바로 비닐의 출발점이에요.
      </P>
      <Pic src="cracker-furnace" alt="창마다 주황 불빛이 새어 나오는 높은 상자 모양 가열로가 줄지어 서 있는 석유화학 공장 그림" />
      <P>
        석유화학 공장에서는 나프타를 <B>800도</B>가 넘는 열로 달궈 잘게 쪼개요. 이 설비를 나프타 분해 설비, 줄여서 <W k="NCC" />라고 해요. 정유공장 증류탑(약 350도)보다 두 배 넘게 뜨거워요.
      </P>
      <P>
        나프타를 쪼개면 가장 많이 나오는 것이 <W k="에틸렌" />이에요. 비닐·용기·파이프의 출발점이 되는 기초 원료라서 <M>‘산업의 쌀’</M>이라고 불러요. 그래서 석유화학 공장의 크기는 에틸렌을 한 해 몇 톤 만들 수 있느냐, 곧 에틸렌 <W k="생산능력" />으로 재요. 뒤에 나오는 ‘설비 249만 톤’, ‘샤힌 180만 톤’ 같은 숫자가 모두 이 기준이에요.
      </P>

      <Sub t={332}>나프타의 45%는 외국에서</Sub>
      <P>
        문제는 한국이 쓰는 나프타의 <B>45%</B>(2025년)를 외국에서 사 온다는 점이에요. 그리고 올봄, 그 나프타가 들어오는 길도 호르무즈에서 막혔어요.
      </P>
      <P>
        그러자 플라스틱 원료(<W k="합성수지" />) 공급가는 톤당 <B>157만 원</B>에서 한 달 만에 <B>230만 원</B> 넘게 뛰었어요. 당시 정부와 업계는 쓰레기봉투 재고가 충분하다고 했지만, 원료 값이 뛰고 수급이 불안하다는 소식에 사재기까지 겹치면서 일부 판매처가 구매 제한을 붙였어요.
      </P>
      <Bars
        title="플라스틱 원료(합성수지) 공급가 (톤당, 2026년 봄)"
        max={230}
        rows={[
          { k: "오르기 전", v: 157, show: "157만 원" },
          { k: "한 달 뒤", v: 230, show: "230만 원 이상", hi: true },
        ]}
      />

      <Sub t={348}>알갱이에서 내 물건까지</Sub>
      <Pic src="pellets" alt="창가 탁자 위 하얀 알갱이 포대 주변으로 비닐봉투·생수병·샴푸통·티셔츠·타이어·운동화가 떠 있는 그림" />
      <P>
        쪼개서 얻은 에틸렌을 길게 이어 붙이면 플라스틱이 돼요. 석유화학 공장은 이것을 쌀알만 한 알갱이로 굳혀 포대에 담아 팔고, 가공 공장이 이 알갱이를 녹여 원하는 모양을 만들어요. 그렇게 비닐봉투·샴푸통·생수병이 만들어지고, 옷을 만드는 폴리에스터와 타이어의 고무까지 이어져요.
      </P>
      <P>
        옷도 예외가 아니에요. 2024년 세계에서 만든 섬유의 <B>약 69%</B>, 열에 일곱이 석유에서 온 <W k="합성섬유" />였어요. 옷 라벨에 폴리에스터라고 적혀 있다면, 그 옷도 원유에서 출발한 거예요.
      </P>
      <Three
        items={[
          <>원유를 끓이면 휘발유와 나프타가 한꺼번에 나와요.</>,
          <>휘발유와 경유는 차와 비행기로, 나프타는 플라스틱과 옷이 돼요.</>,
          <>
            같은 원유에서 나온 <B>형제</B>인 셈이에요. 그런데 올해 이 형제의 성적표가 정반대로 갈렸어요.
          </>,
        ]}
      />
      <Note title="정유와 석유화학, 한 줄로 구분하기">
        <p>정유는 원유를 ‘나누는’ 산업이고 최종 제품은 연료예요. 석유화학은 나프타를 ‘쪼개고 이어 붙이는’ 산업이고 최종 제품은 소재예요.</p>
        <p>그래서 정유의 이익은 정제마진으로, 석유화학의 이익은 에틸렌 값과 나프타 값의 차이(스프레드)로 봐요. 필기와 면접에서 두 산업을 섞어 말하지 않는 것만으로도 답이 또렷해져요.</p>
      </Note>
      <News headline="나프타 수입 차질에 합성수지 값 급등">비닐봉투·포장재를 만드는 원료 값이 뛰었다는 뜻이에요. 몇 주 뒤 내가 사는 비닐 제품 값으로 이어질 수 있어요.</News>
      <Remember>나프타를 800도로 쪼개면 에틸렌, 이어 붙이면 플라스틱. 그 나프타의 절반 가까이를 사 와요.</Remember>
      <NextUp to={CH.history}>역사 · 울산 60년과 중국</NextUp>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 4. 역사 — 울산 60년, 최고의 손님 중국                                    */
/* ------------------------------------------------------------------ */

const COMPLEXES = [
  { year: "1972", where: "울산", coast: "동해안" },
  { year: "1979", where: "여수", coast: "남해안" },
  { year: "1991", where: "대산", coast: "서해안" },
];

function HistoryChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            1964년 울산의 첫 정유공장은 하루 <B>3만 5,000배럴</B>. 지금 울산의 한 단지는 <B>84만 배럴</B>, 24배예요.
          </>,
          <>
            석유화학 단지는 <B>울산 → 여수 → 대산</B> 순서로, 모두 큰 배가 닿는 바닷가에 들어섰어요.
          </>,
          <>
            최고의 손님이던 <B>중국</B>이 직접 공장을 지으면서 손님이 경쟁자가 됐어요.
          </>,
        ]}
      />
      <Sub t={400}>1964년 울산 바닷가</Sub>
      <Pic src="ulsan-1964" alt="불꽃이 타오르는 정유탑을 배경으로 옛날 옷차림의 사람들이 손뼉을 치며 기뻐하는 그림" />
      <P>
        같은 원유에서 나온 형제의 성적표가 왜 이렇게 갈렸는지, 실마리는 60년 전 울산에 있어요. 1964년 울산 바닷가에서 한국의 첫 정유공장이 돌기 시작했어요. 하루에 원유 <B>3만 5,000배럴</B>을 처리하는 공장이었어요.
      </P>
      <P>
        지금 울산의 한 정유 단지는 하루 <B>84만 배럴</B>을 처리해요. 60년 만에 <M>24배</M>가 된 거예요.
      </P>
      <Bars
        title="울산 정유공장의 하루 처리량"
        max={84}
        rows={[
          { k: "1964년 첫 정유공장", v: 3.5, show: "3만 5,000배럴" },
          { k: "지금 울산의 한 단지", v: 84, show: "84만 배럴", hi: true },
        ]}
      />
      <Sub t={421}>석유화학 단지 세 곳</Sub>
      <P>
        정유공장에 이어 석유화학 단지가 차례로 들어섰어요. 1972년 동해안의 울산, 1979년 남해안의 여수, 1991년 서해안의 대산이에요. 셋 다 큰 배가 바로 들어오는 바닷가예요. 원유와 나프타를 배로 들여와 곧장 공장에 넣고, 만든 제품을 다시 배에 실어 내보내기 좋은 자리이기 때문이에요.
      </P>
      <div className="grid grid-cols-3 gap-2">
        {COMPLEXES.map((x) => (
          <div key={x.where} className="rounded-2xl bg-canvas px-3 py-3 text-center shadow-level-1">
            <p className="tabular type-caption font-bold text-ink-mute">{x.year}</p>
            <p className="mt-0.5 type-heading-sm text-ink">{x.where}</p>
            <p className="type-caption text-ink-secondary">{x.coast}</p>
          </div>
        ))}
      </div>
      <Pic src="korea-coast" alt="초록 언덕 아래 바닷가에 하얀 둥근 저장 탱크가 늘어서 있고, 주황색 유조선 여러 척이 들어오는 그림" />

      <Sub t={434}>최고의 손님, 중국</Sub>
      <Pic src="export-port" alt="공장 옆 부두에서 하얀 포대를 가득 실은 트럭들이 줄지어 큰 화물선에 짐을 싣는 그림" />
      <P>
        이렇게 만든 플라스틱 원료를 가장 많이 사 간 나라는 중국이었어요. 1992년 한중 수교 뒤, 2000년대에 빠르게 크던 중국은 한국의 플라스틱 원료를 사고 또 샀어요. 2010년에는 한국 석유화학 수출의 <B>47.8%</B>가 중국으로 갔어요. 두 개 가운데 하나꼴이에요.
      </P>

      <Sub t={456}>손님이 직접 공장을 짓다</Sub>
      <Pic src="china-shop" alt="작은 가게 앞에서 손을 흔드는 주인 옆으로, 트럭들이 길 건너 새로 지은 거대한 공장으로 줄지어 들어가는 그림" />
      <P>
        그런데 이 최고의 손님이 직접 공장을 짓기 시작했어요. 중국의 에틸렌 생산능력은 2019년 <B>2,711만 톤</B>에서 2025년 <B>6,290만 톤</B>으로, 6년 만에 <B>2.3배</B>가 됐어요. 한국 전체의 생산능력(약 <B>1,280만 톤</B>)과 견주면 약 5배예요.
      </P>
      <Bars
        title="에틸렌 생산능력 (한 해)"
        max={6290}
        rows={[
          { k: "중국 · 2019년", v: 2711, show: "2,711만 톤" },
          { k: "중국 · 2025년", v: 6290, show: "6,290만 톤", hi: true },
          { k: "한국 (최근 집계)", v: 1280, show: "1,280만 톤" },
        ]}
        note="중국 2019년 값은 수출입은행, 2025년 값은 미국 조사기관 로듐그룹 집계라 기관이 달라요. 로듐그룹은 2020년보다 80% 늘었다고 봐요."
      />
      <P>
        그러자 한국이 중국에 팔던 비닐 원료(저밀도 폴리에틸렌, LDPE) 한 품목의 수출은 2021년 <B>15.95억 달러</B>에서 2025년 <B>7.23억 달러</B>로 줄었어요. 4년 만에 절반 넘게 사라진 거예요.
      </P>
      <So>손님이 경쟁자가 됐어요. 석유화학의 어려움은 올해 갑자기 생긴 게 아니라, 몇 년째 이어진 흐름 위에 있어요.</So>
      <Note title="금공 준비생이라면 · 산업을 보는 틀 하나">
        <p>
          수출 산업을 볼 때 ‘누가 사 주는가’와 ‘그 손님이 직접 만들기 시작했는가’를 함께 보면 산업의 앞날이 보여요. 앞선 산업 A-Z의 조선업·반도체 편에도 중국과의 경쟁이 빠지지 않았어요.
        </p>
        <p>정책금융기관 면접에서 산업 질문을 받으면, 이 틀로 ‘손님 → 경쟁자 → 한국이 할 일’ 순서로 말해 보세요.</p>
      </Note>
      <Remember>울산에서 시작해 세계적인 규모로 컸지만, 가장 큰 손님이던 중국이 이제 가장 큰 경쟁자예요.</Remember>
      <NextUp to={CH.now}>올해 · 정반대 성적표</NextUp>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 5. 올해 — 정반대 성적표, 끄는 공장과 켜는 공장                            */
/* ------------------------------------------------------------------ */

function NowChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            3분기 정유 4사는 <B>4조 6,581억 원</B>을 벌었고, 석유화학 4사의 화학 부문은 <B>5,225억 원 적자</B>였어요.
          </>,
          <>
            같은 전쟁인데 기름은 <B>모자라서</B> 벌었고, 플라스틱은 <B>넘쳐서</B> 못 벌었어요.
          </>,
          <>
            끄기로 승인한 설비는 <B>249만 톤</B>, 실제로 멈춘 게 확인된 건 <B>47만 톤</B>. 울산에선 <B>180만 톤</B>이 2027년부터 새로 켜질 예정이에요.
          </>,
        ]}
      />
      <Sub t={483}>같은 원유, 정반대 성적표</Sub>
      <Pic src="split-complex" alt="한 울타리 안의 공장 단지가 반으로 나뉘어, 왼쪽은 금빛으로 빛나며 동전이 날리고 오른쪽은 칙칙한 보랏빛으로 가라앉아 있는 그림" />
      <P>
        올해 3분기, 같은 원유에서 나온 두 형제의 성적표는 정반대였어요. 정유사 네 곳은 석 달 동안 <B>4조 6,581억 원</B>의 영업이익을 냈어요. 1년 전 같은 분기의 <B>약 5배</B>예요. 반면 석유화학 회사 네 곳의 화학 부문은 상반기의 흑자에서 다시 <B>5,225억 원 적자</B>로 돌아섰어요.
      </P>
      <Bars
        title="2026년 3분기 영업손익"
        max={46581}
        rows={[
          { k: "정유 4사 합", v: 46581, show: "+4조 6,581억 원", hi: true },
          { k: "석유화학 4사 (화학 부문 합)", v: -5225, show: "−5,225억 원" },
        ]}
        note="정유 4사는 SK에너지·GS칼텍스·에쓰오일·HD현대오일뱅크예요. SK는 SK에너지 법인 값이고, 나머지 세 회사는 윤활유·석유화학까지 포함한 회사 전체 값이에요."
      />
      <P>
        한 회사 안에서도 그랬어요. HD현대오일뱅크의 정유 부문은 3분기에 <B>8,216억 원</B>을 벌었는데, 같은 회사의 석유화학 부문은 <B>1,238억 원</B> 적자였어요. 한 울타리 안에서 기름을 파는 부서는 웃고, 플라스틱 원료를 파는 부서는 운 거예요.
      </P>

      <Sub t={523}>기름은 모자라서, 플라스틱은 넘쳐서</Sub>
      <Pic src="diesel-trucks" alt="주유소로 이어지는 길에 경유 트럭들이 끝없이 줄지어 서 있는 그림" />
      <P>
        먼저 기름 쪽을 보면, 러시아와 중동의 정유공장이 멈추면서 세계에 <B>경유</B>가 모자랐던 것이 큰 이유로 풀이돼요. 모자라면 값이 뛰어요. 아시아 기름값의 기준인 싱가포르 복합 정제마진은 10월 첫 주에 배럴당 <B>37.1달러</B>였어요. 업계가 보는 본전(4~5달러)의 <M>여덟 배 안팎</M>이에요. 4월 첫 주에는 <B>82.3달러</B>까지 치솟기도 했어요.
      </P>
      <Bars
        title="싱가포르 복합 정제마진 (배럴당)"
        max={82.3}
        rows={[
          { k: "업계가 보는 본전", v: 4.5, show: "4~5달러" },
          { k: "2026년 10월 첫 주", v: 37.1, show: "37.1달러", hi: true },
          { k: "2026년 4월 첫 주", v: 82.3, show: "82.3달러" },
        ]}
      />
      <P>
        플라스틱 쪽은 정반대였어요. 봄에는 원료 길이 막혀 값이 잠깐 뛰었지만, 세계 시장에는 중국산 플라스틱이 넘쳐났어요. 그래서 3분기에는 비싸게 사 온 원료로 만든 물건을 싸게 팔아야 했어요.
      </P>
      <Note kind="industry" title="상반기 흑자는 ‘시차’ 덕분이었다는 풀이">
        <p>업계와 증권가에서는 석유화학의 상반기 흑자가 실력이라기보다 시차 덕분이었다고 봐요. 전쟁 전에 싸게 사 둔 원료로 만든 물건을 오른 값에 팔았다는 거예요. 3분기에는 거꾸로 비싸게 산 원료가 들어오고 물건값은 내렸어요.</p>
      </Note>
      <So>같은 전쟁인데 기름은 모자라서 벌었고, 플라스틱은 넘쳐서 못 벌었어요.</So>

      <Sub t={561}>결국 공장을 끄기로</Sub>
      <Pic src="lights-off" alt="작업복을 입은 사람들이 지켜보는 가운데 한 사람이 큰 레버를 내리고, 뒤편 공장 건물의 불이 하나둘 꺼지는 그림" />
      <P>
        넘쳐서 못 버는 상황이 이어지면 공장을 계속 돌리기 어려워요. 그래서 석유화학 쪽은 공장 일부를 끄기로 했어요. 2025년 8월 정부는 나프타 분해 설비를 <B>270만~370만 톤</B> 줄이는 목표를 내놓았고, 같은 날 10개 회사가 이를 위한 자율협약을 맺었어요. 국내 전체 능력(1,470만 톤)의 18~25%예요.
      </P>
      <P>
        정부가 올해 7월까지 승인한 감축 계획은 대산 110만 톤과 여수 139만 톤, 합쳐서 <B>249만 톤</B>이에요. 최소 목표(270만 톤)의 92%예요. 그런데 그때 실제로 멈춘 것이 확인된 설비는 여수 한 곳의 <B>47만 톤</B>이었어요. 이 설비는 2025년 8월부터 멈춰 있었어요. <M>끄기로 한 것과 실제로 끈 것은 달라요.</M>
      </P>
      <Bars
        title="끄기로 한 것과 끈 것 (에틸렌 생산능력 · 2026년 7월 기준)"
        max={270}
        rows={[
          { k: "최소 목표", v: 270, show: "270만 톤" },
          { k: "정부가 승인한 계획 (대산+여수)", v: 249, show: "249만 톤", hi: true },
          { k: "실제로 멈춘 게 확인된 설비", v: 47, show: "47만 톤" },
        ]}
      />
      <Pic src="dark-factory" alt="셔터가 내려진 상가 거리에서 앞치마를 두른 사람이 빗자루질을 하고, 멀리 공장 단지가 보이는 그림" />
      <P>
        공장이 흔들리면 그 앞 도시도 흔들려요. 여수상공회의소 집계로 여수 산업단지에서 일하는 사람은 2025년 1분기 <B>2만 4,686명</B>에서 2026년 1분기 <B>2만 645명</B>으로, 1년 새 <B>16.4%</B> 줄었어요. 여섯 명 가운데 한 명꼴로 줄어든 셈이에요.
      </P>

      <Sub t={596}>그런데 울산에는 새 공장이</Sub>
      <Pic src="new-plant" alt="안전모를 쓴 사람들이 크레인이 서 있는 반짝이는 새 석유화학 공장을 바라보는 그림" />
      <P>
        같은 시기 울산에서는 오히려 새 공장이 올라갔어요. 에쓰오일이 약 <B>9조 원</B>을 들여 지은 석유화학 공장으로, 이름은 아랍어로 ‘매’를 뜻하는 <W k="샤힌" />이에요. 11월 25일 준공 기념식을 열었어요. 에쓰오일의 최대주주는 지난해 한국에 원유를 가장 많이 판 사우디아라비아의 국영 석유회사 아람코예요.
      </P>
      <P>
        샤힌의 크기는 에틸렌 한 해 <B>180만 톤</B>이에요. 정부가 끄기로 승인한 249만 톤의 <B>72%</B>에 이르러요. 한 나라 안에 끄는 설비와 켜는 설비가 함께 있는 거예요.
      </P>
      <Bars
        title="끄는 설비와 켜는 설비 (에틸렌 생산능력)"
        max={249}
        rows={[
          { k: "끄기로 승인한 설비", v: 249, show: "249만 톤" },
          { k: "새로 켜지는 샤힌", v: 180, show: "180만 톤", hi: true },
        ]}
        note="샤힌은 2027년 1월부터 차례로 가동할 예정이에요."
      />
      <Note kind="industry" title="‘실제로 줄어드는 건 69만 톤’이라는 계산">
        <p>업계 일부에서는 끄기로 한 249만 톤에서 새로 켜지는 180만 톤을 빼면, 나라 전체로 줄어드는 양은 약 69만 톤에 그친다고 계산해요. 다만 정부가 감축 목표의 기준으로 삼은 국내 능력 1,470만 톤에는 샤힌의 180만 톤이 이미 들어 있는 것으로 알려졌어요.</p>
      </Note>
      <P>
        이 공장을 보는 눈은 갈려요. 지은 회사는 낡은 설비를 정리하자는 것이 구조조정이니, 효율 높은 최신 설비는 그 방향에 맞는다는 입장이에요. 반면 서강대 이덕환 명예교수는 구조조정 와중에 대규모 새 설비가 가동되는 것은 ‘불편한 상황’이라고 말했어요.
      </P>
      <News headline="석유화학 설비 감축 계획 승인">‘승인’은 끄기로 약속했다는 뜻이지 이미 껐다는 뜻은 아니에요. 실제로 멈춘 날짜와, 같은 시기 새로 켜지는 설비를 함께 세어 봐야 해요.</News>
      <Remember>기름은 모자라서 벌고, 플라스틱은 넘쳐서 공장을 꺼요. 끄기로 한 것·끈 것·새로 켜지는 것을 나눠 세요.</Remember>
      <NextUp to={CH.policy}>금공 노트 · 사업재편과 정책금융</NextUp>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 6. 금공 노트 — 사업재편과 정책금융 (영상에 없는 장)                       */
/* ------------------------------------------------------------------ */

/** 정책금융의 도구 한 장 */
function ToolCard({ n, name, plain, amount, children }: { n: number; name: string; plain: string; amount: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
      <div className="flex items-start gap-2.5">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary tabular type-caption font-extrabold text-on-primary">{n}</span>
        <div className="min-w-0">
          <p className="type-body-md font-bold text-ink [word-break:keep-all]">
            {name} <span className="font-medium text-ink-mute">· {plain}</span>
          </p>
          <p className="tabular text-[20px] leading-tight font-extrabold tracking-[-0.02em] text-primary-text">{amount}</p>
        </div>
      </div>
      <p className="mt-2 type-body-md leading-relaxed text-ink-secondary ko-justify">{children}</p>
    </div>
  );
}

/** 대산 1호 · 여수 1호 나란히 */
const COMPARE: { k: string; a: ReactNode; b: ReactNode }[] = [
  { k: "승인", a: "2026년 2월 23일", b: "2026년 7월 20일" },
  { k: "멈출 에틸렌 설비", a: "110만 톤 (3년 동안)", b: "139만 톤 (3년 동안)" },
  { k: "정부 지원 (발표)", a: "2조 1,000억 원 이상", b: "7,000억 원 이상" },
  { k: "정책금융", a: "산은 주도 · 신규자금 최대 1조 · 영구채 전환 최대 1조 · 상환유예 약 7조 9,000억", b: "채권금융기관 신규자금 최대 4,500억 · 무보 수입보험 2,000억" },
  { k: "회사가 넣는 돈 (증자)", a: "1조 2,000억 원", b: "5,450억 원" },
  { k: "지금", a: "통합법인 2026년 9월 1일 출범", b: "새 회사 출범 목표 2027년 상반기로 밀림" },
];

function Compare() {
  return (
    <div className="overflow-hidden rounded-2xl bg-canvas shadow-level-1">
      <div className="grid grid-cols-[5.5rem_1fr_1fr] gap-px bg-hairline type-caption sm:grid-cols-[8rem_1fr_1fr]">
        <div className="bg-canvas-soft px-2.5 py-2" />
        <div className="bg-brand-dark px-2.5 py-2 font-bold text-on-primary">대산 1호</div>
        <div className="bg-brand-dark px-2.5 py-2 font-bold text-on-primary">여수 1호</div>
        {COMPARE.map((r) => (
          <div key={r.k} className="contents">
            <div className="bg-canvas-soft px-2.5 py-2 font-bold text-ink-secondary [word-break:keep-all]">{r.k}</div>
            <div className="bg-canvas px-2.5 py-2 text-ink [word-break:keep-all]">{r.a}</div>
            <div className="bg-canvas px-2.5 py-2 text-ink [word-break:keep-all]">{r.b}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 논술·면접 쟁점 한 장 — 양쪽 근거 + 답의 실마리 */
function Issue({ n, q, sides, hint }: { n: number; q: string; sides: { who: string; body: ReactNode }[]; hint: ReactNode }) {
  return (
    <section className="space-y-2.5 border-t border-dashed border-hairline pt-4">
      <p className="flex gap-2 type-heading-sm text-ink [word-break:keep-all]">
        <span className="shrink-0 text-primary-text">Q{n}.</span>
        <span>{q}</span>
      </p>
      <div className="grid gap-2 md:grid-cols-2">
        {sides.map((s) => (
          <div key={s.who} className="rounded-2xl bg-canvas-soft px-3.5 py-3">
            <p className="type-caption font-bold text-ink-mute">{s.who}</p>
            <p className="mt-1 type-body-md leading-relaxed text-ink-secondary ko-justify">{s.body}</p>
          </div>
        ))}
      </div>
      <Note title="답의 실마리">{hint}</Note>
    </section>
  );
}

/** 필기 용어 — 누르면 뜻 */
const TERMS: GlossKey[] = ["정제마진", "스프레드", "생산능력", "공급과잉", "사업재편", "신규자금", "영구채", "상환유예", "수입보험", "자구노력", "최고가격제", "공급 충격"];

function TermGrid() {
  const open = useContext(GlossCtx);
  return (
    <div className="flex flex-wrap gap-1.5">
      {TERMS.map((k) => (
        <button key={k} type="button" onClick={() => open(k)} className={cn("rounded-full border border-dashed border-primary/60 bg-canvas px-3 py-1.5 type-body-md font-semibold text-ink hover:bg-ev-written-soft", anim)}>
          {k}
        </button>
      ))}
    </div>
  );
}

const MORE = [
  { href: "/magazine/8", label: "산업은행 딥다이브 — 돈 버는 법부터 부서까지" },
  { href: "/magazine/7", label: "국민성장펀드 처음부터 끝까지 — 산은 논술·면접" },
  { href: "/magazine/10", label: "수은 논술, 시험 전에 읽는 네 주제" },
];

function PolicyChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            정부 지원 ‘○조 원’은 현금이 아니라 대부분 <B>빌려주고·바꿔 주고·미뤄 주고·보증하는</B> 돈이에요.
          </>,
          <>
            대산 1호는 <B>산업은행</B>이 이끄는 채권금융기관이 돈을 대고, 여수 1호에는 <B>무역보험공사</B>의 수입보험도 더해져요.
          </>,
          <>
            늘 <B>회사의 자구노력</B>이라는 조건이 붙고, 논술·면접에서는 그 조건과 형평성을 물어요.
          </>,
        ]}
      />
      <Jumps
        items={[
          { id: "p-daesan", label: "대산 1호 · 도구 셋과 회사 몫" },
          { id: "p-yeosu", label: "여수 1호 · 수입보험" },
          { id: "p-issues", label: "논술·면접 쟁점 넷" },
          { id: "p-terms", label: "필기 용어" },
        ]}
      />
      <Sub>구조조정의 돈줄, 정책금융</Sub>
      <Pic src="policy" alt="기둥이 있는 은행 건물에서 뻗은 손이 커다란 보라색 우산을 받쳐, 파이프로 이어지는 두 석유화학 공장을 덮어 주고 그 아래로 서류와 동전이 내려오는 그림" />
      <P>
        앞 장에서 본 공장 끄기는 회사 혼자 하기 어려운 일이에요. 설비를 멈추면 당장 매출이 줄고, 공장을 합치고 더 비싼 제품으로 바꾸는 데는 오히려 새 돈이 들어요. 그동안 빌린 돈의 만기도 돌아와요. 그래서 정부는 회사들이 낸 <W k="사업재편" /> 계획을 승인하면서 금융·세금·인허가를 묶은 지원을 함께 내놓아요. 회사끼리 합치는 일을 돕는 특별법도 2025년 12월 국회를 통과해 2026년 4월 21일부터 시행되고 있어요.
      </P>
      <P>
        이 지원에서 돈을 대는 한가운데에 정책금융기관이 있어요. 대산 1호의 금융지원은 산업은행이 이끄는 <W k="채권금융기관" />이 확정했고, 여수 1호에서는 무역보험공사가 수입보험으로 힘을 보탰어요. 금공을 준비한다면 <M>‘정부가 몇조 원을 지원한다’는 제목 뒤에 어떤 도구들이 들어 있는지</M> 알아 두면 좋아요.
      </P>

      <Sub id="p-daesan">대산 1호 — 2조 원 금융지원을 뜯어 보면</Sub>
      <P>
        대산 1호는 HD현대오일뱅크·HD현대케미칼과 롯데케미칼이 충남 대산에 있는 석유화학 공장을 하나로 합치고, 에틸렌 설비 <B>110만 톤</B>의 가동을 앞으로 3년 동안 멈추는 계획이에요. 정부가 2026년 2월 23일 승인했고, 두 회사 쪽이 지분을 절반씩 가진 통합법인이 9월 1일 출범했어요.
      </P>
      <P>
        정부가 내놓은 지원은 <B>2조 1,000억 원 이상</B>이고, 그 가운데 <B>2조 원 규모</B>가 금융지원이에요. 산업은행은 3월 20일 채권금융기관 자율협의회를 열어 이 금융지원을 확정했어요. 2조 원은 새로 빌려주는 돈 최대 1조 원과 영구채로 바꿔 주는 돈 최대 1조 원을 더한 값이고, 기존 빚의 상환을 미뤄 주는 상환유예가 따로 붙어요. 여기에 회사도 스스로 돈을 넣어요.
      </P>
      <div className="grid gap-2.5 md:grid-cols-2">
        <ToolCard n={1} name="신규자금" plain="새로 빌려주는 돈" amount="최대 1조 원">
          설비를 합치고 고부가·친환경 제품으로 바꾸는 데 써요. 이 가운데 투자자금 <B>4,300억 원</B>은 산업은행이 맡아요.
        </ToolCard>
        <ToolCard n={2} name="영구채 전환" plain="빚을 자본에 가까운 돈으로" amount="최대 1조 원">
          기존 대출을 <W k="영구채" />로 바꿔요. 장부에서 빚이 줄어 재무구조가 나아져요.
        </ToolCard>
        <ToolCard n={3} name="상환유예" plain="갚을 날을 뒤로" amount="약 7조 9,000억 원">
          협약 채무를 사업재편 기간인 3년(2028년까지) 동안 갚지 않아도 되게 미뤄요(<W k="상환유예" />).
        </ToolCard>
        <ToolCard n={4} name="회사의 몫" plain="채권단 지원이 아니라 회사가 넣는 돈" amount="1조 2,000억 원">
          두 회사가 <B>6,000억 원씩</B> <W k="유상증자" />로 돈을 넣어요. 이것이 <W k="자구노력" />이에요.
        </ToolCard>
      </div>
      <P>
        금액만 보면 2조 원이지만, 현금을 그냥 주는 것이 아니라 새로 빌려주고 빚의 성격을 바꿔 주는 돈이에요. 여기에 갚을 날을 미뤄 주는 상환유예가 더해지고, 회사가 먼저 돈을 넣는다는 조건이 붙어요. 승인 무렵 정부의 메시지도 ‘자구노력 확실하면 지원’으로 정리됐어요.
      </P>
      <Note title="영구채 전환은 왜 쓸까">
        <p>
          빚을 영구채로 바꾸면 회사가 정해진 날에 갚아야 하는 부담이 사라지고, 조건을 갖추면 회계에서 자본으로 잡혀 부채비율이 낮아져요. 은행 입장에서는 돈을 떼일 위험을 무릅쓰고 당장 받아 내는 대신, 회사를 살려 나중에 더 많이 돌려받을 가능성을 키우는 선택이에요.
        </p>
        <p>빚을 주식으로 바꾸는 ‘출자전환’과 함께 알아 두면, 구조조정 지원 문제를 풀 때 도구를 나눠 설명할 수 있어요.</p>
      </Note>

      <Sub id="p-yeosu">여수 1호 — 무역보험공사의 수입보험</Sub>
      <P>
        여수 1호는 여천NCC·롯데케미칼·한화솔루션·DL케미칼 네 회사가 에틸렌 설비 <B>139만 톤</B>을 3년 동안 멈추고, 남는 공장을 합치는 계획이에요. 정부는 2026년 7월 20일 승인하고 22일 발표했어요. 금융·세금·인허가·연구개발 지원을 합쳐 <B>7,000억 원 이상</B>이고, 그 가운데 금융지원이 <B>6,500억 원 이상</B>이에요.
      </P>
      <P>
        산업은행 등 채권금융기관은 설비를 합치고 고부가 제품으로 바꾸는 데 최대 <B>4,500억 원</B>의 신규자금을 공급하고, 기존 빚의 상환을 미뤄 줘요. 무역보험공사는 <B>2,000억 원</B> 규모의 <W k="수입보험" /> 지원을 늘려요. 수입보험료를 최대 30% 깎아 주고, 보증한도를 최대 2배로 늘려 주는 방식이에요.
      </P>
      <P>
        회사 쪽에서는 한화솔루션과 DL케미칼이 <B>2,725억 원씩</B>, 모두 5,450억 원을 증자해 여천NCC의 빚을 갚기로 했어요. 다만 새 회사의 출범 목표는 2027년 상반기로 밀렸어요.
      </P>
      <Compare />

      <Sub>아직 남은 곳 — 여수 2호, 울산</Sub>
      <P>
        여수의 두 번째 계획(LG화학·GS칼텍스)은 아직 승인 전이에요. LG화학은 11월 5일 ‘연내 사업 재편 계획안 제출을 목표로 최선을 다하겠다’고 밝혔어요. 늦어지는 이유로는 지주회사 규제와 외국 주주의 동의 문제가 보도됐어요. 울산은 세 회사가 누가 얼마나 줄일지 아직 합의하지 못했어요. 앞으로 ‘여수 2호’나 ‘울산 재편안’ 뉴스가 나오면 위의 표와 같은 틀, 곧 멈출 설비·정부 지원·회사의 몫으로 나눠 읽으면 돼요.
      </P>

      <Sub id="p-issues">논술·면접에서는 이렇게 물어요</Sub>
      <P>
        석유화학 구조조정은 정책금융의 역할을 묻기 좋은 주제예요. 아래 쟁점은 어느 한쪽이 정답인 문제가 아니라, 양쪽 근거를 숫자와 함께 쓸 수 있는지를 보는 질문이에요.
      </P>
      <Issue
        n={1}
        q="세금과 정책금융으로 민간 기업의 구조조정을 도와도 될까요?"
        sides={[
          { who: "도와야 한다는 근거", body: <>나이스신용평가는 국내 석유화학 회사들의 지난해 수출의존도를 57%로 봤어요. 산업이 무너지면 수출과 지역 고용이 함께 흔들려요. 여수산단에서 일하는 사람은 1년 새 16.4% 줄었어요.</> },
          { who: "조심해야 한다는 근거", body: <>지원은 설비를 줄이겠다는 약속을 전제로 해요. 그런데 대산의 110만 톤 설비가 실제로 언제 멈추는지는 회사가 밝히지 않았고, 2026년 7월 기준으로 실제로 멈춘 것이 확인된 설비는 여수의 47만 톤이었어요.</> },
        ]}
        hint={
          <>
            <p>지원 자체보다 ‘조건’에 초점을 두면 균형 잡힌 답이 돼요. 회사가 먼저 돈을 넣었는지(자구노력), 약속한 설비를 실제로 멈췄는지(이행 점검), 지원이 주는 돈인지 빌려주는 돈인지를 나눠 쓰는 거예요.</p>
            <p>앞 장의 ‘끄기로 한 249만 톤과 실제로 멈춘 47만 톤’이 바로 이행 점검의 숫자예요.</p>
          </>
        }
      />
      <Issue
        n={2}
        q="누가 먼저, 얼마나 줄여야 할까요?"
        sides={[
          { who: "정부", body: <>문신학 산업통상부 차관은 사업재편이 성공하려면 무임승차 없이 모든 산단이 참여해야 한다고 말했어요(2026년 7월 22일).</> },
          { who: "업계", body: <>업계에서는 “먼저 덜어낸 곳만 손해”라는 목소리도 나와요.</> },
        ]}
        hint={
          <p>
            공급과잉 산업에서는 모두가 함께 줄여야 값이 회복되는데, 각자는 남이 먼저 줄이길 기다리는 편이 유리해요. 경제학의 <W k="죄수의 딜레마" />와 같은 구조라, 정부와 채권단이 나서서 조율하는 이유가 돼요. 울산처럼 누가 얼마나 줄일지 합의가 늦어지는 상황을 설명할 때 꺼내 쓸 수 있는 틀이에요.
          </p>
        }
      />
      <Issue
        n={3}
        q="한쪽에서 끄는데 다른 쪽에서 새로 켜는 설비, 어떻게 봐야 할까요?"
        sides={[
          { who: "숫자", body: <>승인한 감축 249만 톤에서 새로 켜지는 샤힌 180만 톤을 빼면 약 69만 톤이라는 업계 계산이 있어요. 다만 감축 목표의 기준(1,470만 톤)에는 샤힌이 이미 들어 있는 것으로 알려졌어요.</> },
          { who: "두 입장", body: <>지은 회사는 낡은 설비 대신 최신 설비가 들어서는 것이 구조조정의 방향에 맞는다고 봐요. 이덕환 서강대 명예교수는 ‘불편한 상황’이라고 말했어요.</> },
        ]}
        hint={
          <p>설비의 ‘양’과 ‘경쟁력’을 나눠 보는 질문이에요. 나라 전체의 양은 덜 줄지만, 낡은 설비가 최신 설비로 바뀌는 효과도 있어요. 어느 쪽에 무게를 두든 줄이는 양과 새로 켜지는 양, 두 숫자를 함께 쓰는 게 핵심이에요.</p>
        }
      />
      <Issue
        n={4}
        q="기름값을 정부가 묶어도 될까요? (정유 쪽 쟁점)"
        sides={[
          { who: "지금 벌어지는 일", body: <>정부는 2026년 3월 13일부터 정유사가 주유소에 넘기는 기름값에 상한을 두는 <W k="최고가격제" />를 시행하고 있어요. 1997년 기름값 자유화 이후 처음이에요. 같은 날 휘발유·경유·등유 수출량도 1년 전 수준으로 묶었고, 상한 때문에 생긴 정유사 손실을 메우려고 올해 추가경정예산에 목적<W k="예비비" /> 4조 2,000억 원을 잡았어요.</> },
          { who: "양쪽 주장", body: <>정부는 지금 끝내면 물가 부담이 크다고 봐요. 반대쪽은 세금 부담, 시장 가격 왜곡, 수출 제한에 따른 정유사의 기회손실을 문제 삼아요.</> },
        ]}
        hint={
          <p>필기 경제학의 최고가격제 그대로예요. 시장 가격보다 낮게 묶으면 물가는 잡지만, 공급이 줄거나 누군가 그 차이를 떠안게 돼요. 이번에는 그 차이를 나라 예산이 떠안는 구조라, 교과서 그래프를 실제 숫자로 설명할 수 있는 사례예요.</p>
        }
      />

      <Sub id="p-terms">필기에 나오는 말로 정리</Sub>
      <P>이 글에 나온 말 가운데 필기와 면접에서 그대로 쓰기 좋은 것만 모았어요. 누르면 뜻이 나와요.</P>
      <TermGrid />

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
      <Remember>정책금융의 지원은 ‘주는 돈’보다 빌려주고·바꿔 주고·미뤄 주고·보증하는 돈이에요. 그리고 늘 회사의 자구노력이라는 조건이 붙어요.</Remember>
      <NextUp to={CH.outlook}>전망과 정리 · 석유는 끝날까</NextUp>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 7. 전망과 정리 — 태우는 석유와 만드는 석유, 뉴스 읽는 법                   */
/* ------------------------------------------------------------------ */

const FIVE = [
  { k: "정제마진", v: "본전(배럴당 4~5달러) 위인지부터 봐요." },
  { k: "호르무즈·두바이유", v: "보통 2~3주 뒤 주유소 가격표로 이어져요." },
  { k: "나프타", v: "내 비닐봉투·포장재 값과 이어져요." },
  { k: "구조조정 ‘승인’", v: "끄기로 한 것과 실제로 끈 것을 나눠 봐요." },
  { k: "샤힌 가동", v: "새로 켜지는 설비도 함께 세요." },
];

/** 숫자를 확인한 자료 — 읽는 흐름을 끊지 않게 마지막에 접어 둬요 */
const REFS: { k: string; v: string }[] = [
  { k: "수출과 원유 수입", v: "산업통상부·뉴시스(2026.01.01), 뉴시스(2026.07.08), 경향신문(2026.06.10)" },
  { k: "호르무즈와 기름값", v: "S&P Global Platts(2026.03.31), IMF 두바이유 월평균(미국 세인트루이스 연은 FRED), 데일리안(2026.06.23)" },
  { k: "정유공장과 정제마진", v: "서울신문(2022.10.11), 머니투데이(2026.06.25), 비즈워치(2024.09.29), 이투데이(2026.01.26), 더팩트(2025.02.05, 대한석유협회), CEO스코어데일리(2025.09.26)" },
  { k: "석유화학", v: "LG화학 보도자료(2016.10.18), 이투데이(2026.04.05), 머니투데이(2026.03.30), 데일리안(2026.03.29), 뉴시스(2026.03.24), Textile Exchange(2025.09)" },
  { k: "역사와 중국", v: "뉴데일리(2013.11.29), 한국민족문화대백과, 파이낸셜뉴스(2026.09.15), 비즈워치(2019.12.17), 조선비즈(2026.01.12, 한국화학산업협회), 머니투데이(2024.07.14, 수출입은행 보고서), 헤럴드비즈(2026.11.05, 로듐그룹), 삼일PwC(2025.05), 딜사이트(2026.09.08, 무역협회 통계)" },
  { k: "올해 실적", v: "비즈워치(2026.11.10·11.13), 지디넷코리아(2026.10.28), CEO스코어데일리(2026.10.16·10.19, 하나증권 집계), 아이뉴스24(하나증권 집계)" },
  { k: "공장 끄기와 샤힌", v: "데일리안(2025.08.20·2026.05.16·07.22), 헤럴드경제(2026.07.05, 여수상공회의소), 이데일리(2026.10.22), 세계일보(2026.11.25), 딜사이트(2025.09.10), 동아일보(2026.04.14), 아주경제(2026.11.18), 비즈워치(2025.09.17)" },
  { k: "사업재편과 정책금융", v: "헤럴드경제(2026.02.24), 이투데이(2026.03.20), MTN(2026.09.01), 뉴시스(2026.07.22), 노컷뉴스(2026.07.22), 파이낸셜뉴스(2026.07.22), 서울경제(2026.11.12), 머니투데이(2026.11.05), 비즈워치(2026.09.14), 뉴데일리(2026.11.16)" },
  { k: "논술 쟁점", v: "딜사이트(나이스신용평가 분석), 뉴시스(2026.03.12), 아시아경제(2026.03.30), 산업통상부(12차 최고가격), 데일리안(2026.07.29)" },
  { k: "전망", v: "IEA 세계에너지전망 2026(Oil & Gas Journal 보도), 뉴데일리(2026.11.16, ICIS), LG화학 실적 설명회(2026.11.05)" },
];

function OutlookChapter() {
  return (
    <div className="space-y-5">
      <Gist
        items={[
          <>
            석유는 <B>태우는 석유</B>(연료)와 <B>만드는 석유</B>(재료)로 나눠 봐야 해요.
          </>,
          <>
            IEA는 두 갈래를 그렸고, ‘만드는 석유’는 지금 <B>넘치는 중</B>이에요(업황이 가장 나쁜 때는 2028~2029년이라는 전망).
          </>,
          <>
            누가 맞을지보다 <B>정제마진</B>과 <B>꺼지는·켜지는 설비</B>, 숫자 두 개를 같이 봐요.
          </>,
        ]}
      />
      <Sub t={640}>전기차가 늘면 석유는 끝날까</Sub>
      <Pic src="fork-road" alt="갈림길 한가운데 원유 방울이 놓여 있고, 한쪽 길에는 자동차와 비행기가, 다른 쪽에는 비닐·옷·타이어 더미가 있는 그림" />
      <P>
        마지막 질문이에요. 전기차가 늘면 석유는 결국 끝날까요? 답하려면 석유를 두 갈래로 나눠 봐야 해요. 차와 비행기를 움직이는 <B>태우는 석유</B>와, 플라스틱과 옷이 되는 <B>만드는 석유</B>예요. 차는 전기로 바꿀 수 있지만, 비행기 연료와 플라스틱은 아직 마땅한 대안이 비싸요.
      </P>
      <Pic src="saf-plane" alt="공항에서 급유차가 비행기에 연료를 넣고, 옆에 금빛 연료 통과 안전 조끼를 입은 작업자가 서 있는 그림" />

      <Sub t={656}>국제에너지기구가 그린 두 갈래</Sub>
      <P>국제에너지기구(IEA)는 앞으로의 세계 석유 수요를 두 갈래로 그렸어요.</P>
      <div className="grid gap-3 md:grid-cols-2">
        <Note kind="outlook" title="지금 정책이 그대로 이어지면">
          <p>세계 석유 수요가 2050년까지 계속 늘어 하루 약 1억 1,400만 배럴에 이르러요.</p>
        </Note>
        <Note kind="outlook" title="각국이 밝힌 정책이 실행되면">
          <p>2030년쯤 하루 약 1억 300만 배럴에서 제자리걸음을 하다가 완만히 줄어요.</p>
        </Note>
      </div>

      <Sub t={672}>만드는 석유는 지금 넘쳐요</Sub>
      <P>그런데 ‘만드는 석유’ 쪽은 지금 공급이 넘치는 중이에요.</P>
      <div className="grid gap-3 md:grid-cols-2">
        <Note kind="outlook" title="시장조사기관 ICIS">
          <p>세계 에틸렌·폴리에틸렌 생산능력이 늘어나는 속도는 2027년에 정점을 찍고, 업황이 가장 나쁜 때는 2028~2029년일 것으로 봐요.</p>
        </Note>
        <Note kind="outlook" title="LG화학 실적 설명회 (11월)">
          <p>2031년까지 동북아에서 닫히는 설비는 약 800만 톤, 새로 생기는 설비는 약 2,900만 톤일 것으로 내다봤어요.</p>
        </Note>
      </div>
      <Note title="누가 맞을지보다, 숫자 두 개">
        <p>기름 쪽은 정제마진이 본전(배럴당 4~5달러) 위에 얼마나 오래 머무는지, 플라스틱 쪽은 꺼지는 설비와 켜지는 설비 가운데 어느 쪽이 빠른지를 함께 보면 흐름이 읽혀요.</p>
        <p>주식을 사고팔 신호가 아니라 업계의 흐름을 읽는 방법이에요.</p>
      </Note>

      <Sub t={702}>처음 질문의 답</Sub>
      <div className="rounded-2xl bg-brand-dark px-5 py-5 text-on-primary">
        <p className="type-micro-cap text-on-primary/70">기름 한 방울 안 나는 한국이 기름을 파는 비결은?</p>
        <p className="mt-1.5 type-heading-sm leading-snug [word-break:keep-all]">사 온 원유를 나누고, 다시 쪼개서, 남는 기름을 내다 파는 거예요.</p>
        <p className="mt-2 type-body-md leading-relaxed text-on-primary/90 [word-break:keep-all]">
          같은 원유 한 방울이 끓여지면 휘발유가 되고, 같은 층의 나프타는 한 번 더 쪼개져 비닐이 돼요. 같은 원유에서 나온 형제지만, 올해 기름은 모자라서 벌었고 플라스틱은 넘쳐서 공장을 줄이고 있어요.
        </p>
      </div>

      <Sub t={728}>기름값·석유화학 뉴스 읽는 법, 다섯 줄</Sub>
      <ol className="space-y-2">
        {FIVE.map((x, i) => (
          <li key={x.k} className="flex gap-3 rounded-2xl bg-canvas px-4 py-3.5 shadow-level-1">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary tabular type-caption font-extrabold text-on-primary">{i + 1}</span>
            <p className="type-body-md text-ink-secondary [word-break:keep-all]">
              <b className="text-ink">{x.k}</b> — {x.v}
            </p>
          </li>
        ))}
      </ol>
      <div className="flex gap-3 rounded-2xl bg-brand-dark px-4 py-3.5 text-on-primary">
        <Landmark className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2} />
        <p className="type-body-md [word-break:keep-all]">
          <b>금공 한 줄 더 · ‘정부 지원 ○조 원’</b> — 새로 빌려주는 돈, 갚을 날을 미뤄 주는 돈, 세금을 깎아 주는 돈을 나눠 보고, 회사가 먼저 넣는 돈이 얼마인지 함께 봐요.
        </p>
      </div>
      <News headline="정유 4사 3분기 영업이익 4조 원대">기름을 나눠 판 차이(정제마진)가 본전보다 훨씬 컸다는 뜻이에요. 같은 시기 석유화학 쪽 실적과 나란히 보면, 같은 원유에서 나온 형제가 왜 갈렸는지 보여요.</News>
      <VideoLink />
      <p className="type-caption text-ink-mute [word-break:keep-all]">
        특정 회사나 주식을 사고팔라고 권하는 글이 아니에요. 회사 숫자는 비교하려고 나란히 놓았을 뿐이고, 전망은 각 기관과 발언자의 의견이에요. 숫자는 2026년 11월 29일 기준이에요.
      </p>
      <details className="group rounded-2xl border border-hairline bg-canvas px-4 py-3">
        <summary className="cursor-pointer list-none type-caption font-bold text-ink-secondary [&::-webkit-details-marker]:hidden">
          이 글의 숫자를 확인한 자료 <span className="font-medium text-ink-mute group-open:hidden">· 눌러서 펼치기</span>
        </summary>
        <ul className="mt-2.5 space-y-1.5 type-caption text-ink-mute [word-break:keep-all]">
          {REFS.map((r) => (
            <li key={r.k}>
              <b className="text-ink-secondary">{r.k}</b> · {r.v}
            </li>
          ))}
          <li>리터 환산(배럴당 5달러 ≈ 리터당 42원)은 2026년 11월 18일 환율 1,333원으로 계산했어요. 배수·비율 가운데 일부(두 배, 24배, 2.3배, 72% 등)는 위 자료의 숫자로 계산한 값이에요.</li>
        </ul>
      </details>
      <p className="type-caption text-ink-mute [word-break:keep-all]">
        산업 A-Z 지난 편은{" "}
        <Link href="/magazine/11" className="font-semibold text-primary-text underline underline-offset-2">
          조선업
        </Link>
        과{" "}
        <Link href="/magazine/13" className="font-semibold text-primary-text underline underline-offset-2">
          반도체
        </Link>
        였어요. 다음 편에서는 뉴스 속 또 다른 산업을 처음부터 풀어 볼게요.
      </p>
    </div>
  );
}

function VideoLink() {
  const id = useContext(VideoCtx);
  if (!id) return null;
  return (
    <a href={watchUrl(id)} target="_blank" rel="noopener noreferrer" className={cn("flex items-center gap-3 rounded-2xl bg-[#ff0033] px-4 py-3.5 text-on-primary shadow-level-1 hover:brightness-105", anim)}>
      <Play className="h-6 w-6 shrink-0 fill-current" strokeWidth={0} />
      <span className="min-w-0 flex-1">
        <span className="block type-body-md font-bold">영상으로 한 번 더 보기</span>
        <span className="block type-caption text-on-primary/85">{VIDEO_LENGTH} · 금콩 산업 A to Z · 유튜브</span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={2.2} />
    </a>
  );
}

/* ------------------------------------------------------------------ */
/* 조립                                                                  */
/* ------------------------------------------------------------------ */

const CHAPTERS: GuideChapter[] = [
  { short: "오프닝", title: "같은 원유 한 방울", lead: "휘발유와 비닐봉투는 같은 원유에서 나와요. 그리고 기름 안 나는 한국의 수출 4위는 기름이에요.", bg: "bg-[#fff7ee]", body: <IntroChapter /> },
  { short: "원유의 길", title: "원유의 길 — 소 한 마리와 유조선", lead: "나눠야 돈이 되는 원유가, 좁은 바닷길을 지나 한국까지 와요.", kong: "큰 배 한 척이 하루치도 안 된대!", bg: "bg-[#eef5ff]", body: <RouteChapter /> },
  { short: "정유공장", title: "정유공장 — 증류탑과 정제마진", lead: "탑 하나에서 다섯 갈래, 그리고 ‘차이’로 버는 얇은 장사.", bg: "bg-[#f3f6ff]", body: <RefineryChapter /> },
  { short: "석유화학", title: "석유화학공장 — 나프타에서 비닐까지", lead: "주유소로 가지 않는 기름이 800도에서 쪼개져 내 물건이 돼요.", bg: "bg-[#f6f4ff]", body: <ChemChapter /> },
  { short: "역사 · 60년", title: "역사 — 울산 60년과 중국", lead: "울산의 첫 정유공장에서, 최고의 손님이 경쟁자가 되기까지.", bg: "bg-[#fffaf3]", body: <HistoryChapter /> },
  { short: "올해 · 성적표", title: "올해 — 정반대 성적표", lead: "기름은 모자라서 벌고, 플라스틱은 넘쳐서 공장을 꺼요.", look: "sweat", bg: "bg-[#fff5f3]", body: <NowChapter /> },
  { short: "금공 노트", title: "금공 노트 — 사업재편과 정책금융", lead: "영상에 없는 장이에요. 구조조정에 정책금융이 돈을 대는 방식과 논술·면접 쟁점을 정리했어요.", kong: "‘2조 원 지원’은 그냥 주는 돈이 아니에요!", look: "suit", bg: "bg-[#eef1ff]", body: <PolicyChapter /> },
  { short: "전망 · 정리", title: "전망과 정리 — 석유는 끝날까", lead: "태우는 석유와 만드는 석유, 그리고 내일부터 뉴스 읽는 다섯 줄.", kong: "다음 산업 편에서 또 만나요!", look: "book", bg: "bg-[#f2fbf5]", body: <OutlookChapter /> },
];

export function PetrochemGuide({ title, video }: { title: string; video: string | null }) {
  return (
    <VideoCtx.Provider value={video}>
      <GlossLayer>
        <GuideShell
          chapters={CHAPTERS}
          eyebrow="금콩 산업 A-Z · 3편 석유화학"
          heading={title}
          sub="석유화학을 하나도 몰라도 괜찮아요. 영상으로 봐도, 글로 읽어도 같은 이야기예요. 글에는 금공 준비생을 위한 장을 하나 더 넣었어요."
          mascot={null}
          tabsLabel="석유화학 A to Z 목차"
          cover={<Cover />}
          coverClass="from-[#ffe8d0]"
        />
      </GlossLayer>
    </VideoCtx.Provider>
  );
}
