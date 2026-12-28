/** 데일리 브리핑을 쉬는 날 (한국 날짜 → 안내 문구). 그날 하루만, 그날 호가 없을 때만 보여요 */
const BRIEFING_REST: Record<string, string> = {
  "2026-12-28": "오늘 브리핑은 하루 쉬어가요. 내일 아침에 다시 만나요",
};

/**
 * 오늘 보여 줄 휴간 안내. 쉬는 날이 아니거나 오늘 호가 이미 나왔으면 null.
 * latestDate = 공개된 가장 최근 호의 날짜
 */
export function briefingRestNotice(today: string, latestDate: string | null | undefined): string | null {
  return latestDate === today ? null : (BRIEFING_REST[today] ?? null);
}
