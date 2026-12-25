import { connection } from "next/server";
import { isCronKind, runAlerts } from "@/lib/server/app-push";
import { dbConfigured } from "@/lib/server/db";

/**
 * 앱 알림 크론 — vercel.json (시각은 UTC, 한국 시간 = +9시간)
 * - d1 오전 9시 내일 일정 · d0 오전 8시 오늘 일정
 * - new 오전 7시~밤 9시 두 시간마다 새 공고·오늘 브리핑·매거진 새 글
 * - reviews 오후 3시 오늘 필기가 있던 기관 — 후기를 남겨 달라고
 * Vercel이 'Authorization: Bearer CRON_SECRET'을 붙여 불러요 (환경변수가 없으면 아무것도 안 해요). ?dry=1 = 보낼 것만 세기
 */
export async function GET(req: Request, ctx: RouteContext<"/api/app/v1/cron/alerts/[kind]">) {
  const secret = process.env.CRON_SECRET;
  // Vercel 기록에서 알림이 왜 안 나갔는지 볼 수 있게 (비밀값은 남기지 않아요)
  if (!secret && req.headers.get("user-agent")?.startsWith("vercel-cron")) console.warn("앱 알림: CRON_SECRET 환경변수가 없어서 보내지 않았어요");
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const { kind } = await ctx.params;
  if (!isCronKind(kind)) return new Response("Not found", { status: 404 });
  if (!dbConfigured()) return Response.json({ error: "DB 없음" }, { status: 503 });

  await connection();
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const result = await runAlerts(kind, { dry });
  console.log("앱 알림", JSON.stringify(result));
  return Response.json(result);
}
