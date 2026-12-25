import type { Company, Recruitment } from "./types";

/**
 * 자동 점검 제안 (클라우드 에이전트가 판단). 일정·새 기관은 올라오는 즉시 반영하고, 근거가 약한 것과 제보 처리만 운영자가 골라요 (server/proposal-apply.ts)
 * - schedule : 채용 일정 데이터 수정 (recruitment-updates.json 에 반영 → 재배포)
 * - feedback : 사용자 제보·공고 제보·의견 처리 방법
 * - company  : 아직 사이트에 없는 기관 추가 (기관 정보 + 첫 채용 일정 — companies.json·recruitment-updates.json 에 반영)
 */

export type ProposalKind = "schedule" | "feedback" | "company";

/** 선택지를 고르면 실제로 일어나는 일 */
export type ProposalAction =
  | "update_schedule" // record 를 일정 데이터에 반영
  | "add_company" // company 를 기관 목록에 더하고 record 를 일정 데이터에 반영
  | "feedback_done" // 제보를 '처리 완료'로
  | "feedback_delete" // 제보 삭제 (스팸·무의미)
  | "none"; // 기록만 하고 아무것도 바꾸지 않음

export interface ProposalOption {
  key: string;
  label: string;
  description?: string;
  action: ProposalAction;
  /** update_schedule·add_company 일 때 반영할 기관 일정 전체 (recruitment-updates.json 의 한 항목) */
  record?: Recruitment;
  /** add_company 일 때 새로 더할 기관 (src/data/generated/companies.json 의 한 항목) */
  company?: Company;
  /** add_company 일 때 미리 찾아 둔 로고 — 반영할 때 public/logos/{id}.png · public/logos/wide/{id}.png 로 커밋 */
  logo?: ProposalLogo;
  /** add_company 일 때 루틴이 찾은 공식 CI 이미지 주소 — 서버가 못 받았으면 반영할 때 scripts/logo-sources.json 에 남겨 PC 에서 채워요 */
  logoUrl?: string;
  wideLogoUrl?: string;
}

/** 새 기관 로고 (서버가 제안을 받을 때 찾아 둔 것, base64 PNG) */
export interface ProposalLogo {
  /** 128×128 아바타 */
  avatar?: string;
  /** 가로형, 최대 480×120 */
  wide?: string;
  source?: string;
  wideSource?: string;
}

export interface ProposalSource {
  title: string;
  url: string;
}

export const PROPOSAL_STATUS = { pending: 0, approved: 1, applied: 2, rejected: 3, failed: 4 } as const;

export const PROPOSAL_STATUS_META: Record<number, { label: string; tone: string }> = {
  0: { label: "검토 대기", tone: "bg-ev-written-soft text-primary-text" },
  1: { label: "반영 대기", tone: "bg-canvas-cream text-lemon" },
  2: { label: "반영 완료", tone: "bg-ev-final-soft text-ev-final" },
  3: { label: "거절", tone: "bg-canvas-soft text-ink-secondary" },
  4: { label: "반영 실패", tone: "bg-ev-doc-soft text-ev-doc" },
};

export const KIND_META: Record<ProposalKind, { label: string; tone: string }> = {
  schedule: { label: "일정 수정", tone: "bg-ev-written-soft text-ev-written" },
  feedback: { label: "제보 처리", tone: "bg-ev-interview2-soft text-ev-interview2" },
  company: { label: "새 기관", tone: "bg-ev-final-soft text-ev-final" },
};

export const CONFIDENCE_META: Record<string, { label: string; tone: string }> = {
  high: { label: "확신 높음", tone: "bg-ev-final-soft text-ev-final" },
  medium: { label: "확신 보통", tone: "bg-canvas-cream text-lemon" },
  low: { label: "확신 낮음", tone: "bg-ev-doc-soft text-ev-doc" },
};

export interface ProposalItem {
  id: number;
  kind: ProposalKind;
  title: string;
  analysis: string;
  companyId: string | null;
  feedbackId: number | null;
  options: ProposalOption[];
  recommended: string | null;
  sources: ProposalSource[];
  confidence: string | null;
  status: number;
  choice: string | null;
  adminNote: string | null;
  result: string | null;
  createdAt: number;
  decidedAt: number | null;
  appliedAt: number | null;
}
