import "server-only";
import { getCompany } from "../data";
import { PROPOSAL_STATUS, type ProposalItem, type ProposalOption } from "../proposals-meta";
import type { Recruitment } from "../types";
import { alioScanOff } from "./alio-scan";
import { db } from "./db";
import { hasReadyLogo } from "./directory";
import { FEEDBACK_STATUS } from "./feedback";
import { addCompanyWithRecord, githubConfig, upsertRecruitmentRecords } from "./github";
import { getProposal, type IncomingResult } from "./proposals";

/**
 * 제안을 사이트에 반영하기.
 * 2026-12-25부터 새 공고·일정 수정·새 기관은 운영자 승인을 기다리지 않고, 점검 루틴이 올리는 즉시 반영해요 (운영자 지시).
 * 운영자 확인을 기다리는 건 근거가 약한 것(확신 낮음·출처 없음), 로고를 못 찾은 새 기관, 그리고 일정과 상관없는 제보 처리뿐이에요.
 */

/** 처리 결과 기록 — 운영자 승인(proposal-actions.ts)과 자동 반영이 함께 써요 */
export async function finishProposal(
  p: ProposalItem,
  option: ProposalOption,
  status: number,
  result: string | null,
  extra: { note?: string | null; feedback?: number } = {},
): Promise<void> {
  const client = await db();
  const now = Date.now();
  await client.execute({
    sql: `UPDATE proposals SET status = ?, choice = ?, admin_note = COALESCE(?, admin_note), result = ?, decided_at = COALESCE(decided_at, ?),
            applied_at = CASE WHEN ? = 2 THEN ? ELSE applied_at END WHERE id = ?`,
    args: [status, option.key, extra.note ?? null, result, now, status, now, p.id],
  });
  if (extra.feedback != null && p.feedbackId != null) {
    await client.execute({
      sql: "UPDATE feedback SET status = ?, handled_at = ? WHERE id = ? AND status = ?",
      args: [extra.feedback, now, p.feedbackId, FEEDBACK_STATUS.open],
    });
  }
}

type Ready = ProposalOption & { record: Recruitment };

/** 바로 반영할 선택지, 또는 운영자 확인을 기다려야 하는 이유 */
function pick(p: ProposalItem): Ready | string {
  const option = p.options.find((o) => o.key === (p.recommended ?? p.options[0]?.key));
  if (!option || (option.action !== "update_schedule" && option.action !== "add_company")) return p.kind === "feedback" ? "제보를 어떻게 처리할지 골라 주세요" : "반영하지 않기를 추천한 제안이에요";
  if (!option.record) return "반영할 일정이 없어요";
  if (p.confidence === "low" || option.record.confidence === "low") return "공식 출처로 확실히 확인하지 못했어요 (확신 낮음)";
  if (!p.sources.length && !option.record.sourceUrl) return "근거 링크가 없어요";
  if (option.action === "add_company") {
    if (!option.company) return "더할 기관 정보가 없어요";
    if (!option.logo?.avatar && !hasReadyLogo(option.company.id)) return "기관 로고를 찾지 못했어요 — 공식 로고 이미지(PNG·JPG) 주소를 logoUrl 에 넣어 같은 dedupeKey 로 다시 올려 주세요";
  }
  return option as Ready;
}

const done = (commitUrl: string | null) => `자동 반영 — 1~2분 뒤 사이트에 보여요${commitUrl ? ` ${commitUrl}` : ""}`;

/**
 * 방금 저장한 제안 가운데 바로 올릴 수 있는 것을 저장소에 커밋해요. 일정은 한 커밋으로 묶고, 새 기관은 로고까지 한 곳에 한 커밋.
 * 커밋이 안 되면 '승인됨'으로 남겨 다음 점검 때 루틴이 저장소에 직접 넣어요(approvedToApply) — 운영자가 누를 것은 없어요.
 */
export async function autoApplyProposals(results: IncomingResult[]): Promise<IncomingResult[]> {
  const fresh = new Set(results.filter((r) => r.id != null && (r.status === "created" || r.status === "updated")).map((r) => r.id!));
  if (!fresh.size) return results;
  const off = await alioScanOff();
  const outcome = new Map<number, Pick<IncomingResult, "applied" | "held">>();
  const schedules: { p: ProposalItem; option: Ready }[] = [];
  const companies: { p: ProposalItem; option: Ready }[] = [];

  for (const id of fresh) {
    const p = await getProposal(id);
    if (!p || p.status !== PROPOSAL_STATUS.pending) continue;
    const option = pick(p);
    const held = typeof option === "string" ? option : off ? "새 공고 자동 등록이 꺼져 있어요" : null;
    if (held || typeof option === "string") {
      outcome.set(id, { held: held ?? undefined });
      await (await db()).execute({ sql: "UPDATE proposals SET result = ? WHERE id = ? AND status = ?", args: [held, id, PROPOSAL_STATUS.pending] });
      continue;
    }
    (option.action === "add_company" ? companies : schedules).push({ p, option });
  }

  const commit = async (batch: { p: ProposalItem; option: Ready }[], run: () => Promise<{ commitUrl: string | null }>) => {
    let status: number = PROPOSAL_STATUS.applied;
    let text: string;
    try {
      if (!githubConfig()) throw new Error("GITHUB_TOKEN 이 설정되지 않았어요");
      text = done((await run()).commitUrl);
    } catch (err) {
      status = PROPOSAL_STATUS.approved;
      text = `바로 반영하지 못했어요 (${err instanceof Error ? err.message : "알 수 없는 오류"}) — 다음 자동 점검 때 저장소에 넣어요`;
      console.error("제안 자동 반영 실패", batch.map((b) => b.p.id), text);
    }
    for (const { p, option } of batch) {
      await finishProposal(p, option, status, text, { feedback: FEEDBACK_STATUS.done });
      outcome.set(p.id, status === PROPOSAL_STATUS.applied ? { applied: true } : { applied: false, held: text });
    }
  };

  // 같은 저장소에 커밋하니 차례로
  if (schedules.length) {
    const names = schedules.map(({ option }) => getCompany(option.record.companyId)?.name ?? option.record.companyId);
    const label = names.length > 3 ? `${names.slice(0, 3).join(", ")} 외 ${names.length - 3}곳` : names.join(", ");
    await commit(schedules, () =>
      upsertRecruitmentRecords(
        schedules.map((s) => s.option.record),
        `일정 반영: ${label} (자동 점검)\n\n${schedules.map((s) => `- ${s.p.title} (제안 #${s.p.id})`).join("\n")}`,
      ),
    );
  }
  for (const c of companies) {
    await commit([c], () =>
      addCompanyWithRecord(c.option.company!, c.option.record, c.option.logo, `새 기관: ${c.option.company!.name} (자동 점검)\n\n${c.p.title} (제안 #${c.p.id})`, {
        url: c.option.logoUrl,
        wide: c.option.wideLogoUrl,
      }),
    );
  }
  return results.map((r) => (r.id != null && outcome.has(r.id) ? { ...r, ...outcome.get(r.id) } : r));
}
