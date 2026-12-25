import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import { scanAlio } from "@/lib/server/alio-scan";
import { automationAuthorized } from "@/lib/server/automation";
import { scanBoards } from "@/lib/server/board-scan";
import { dbConfigured } from "@/lib/server/db";

/** 잡알리오 목록 1~2쪽 + 새 공고 상세 최대 40건, 기관 게시판 30여 곳 */
export const maxDuration = 120;
/** 잡알리오와 기관 누리집은 국내 서버라 서울에서 불러요 */
export const preferredRegion = "icn1";

/**
 * 새 공고 자동 감지 크론 — vercel.json (한국 시간 오전 8시~저녁 6시, 한 시간마다)
 * 크론은 'Authorization: Bearer CRON_SECRET', 루틴은 AUTOMATION_TOKEN 으로 불러요. ?dry=1 = 올릴 것만 보고 저장하지 않아요
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const cron = Boolean(secret) && req.headers.get("authorization") === `Bearer ${secret}`;
  if (!cron && !automationAuthorized(req)) return new Response("Unauthorized", { status: 401 });
  if (!dbConfigured()) return Response.json({ error: "DB 없음" }, { status: 503 });
  await connection();
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  // 둘 다 같은 파일에 커밋할 수 있어서 차례로
  const result = await scanAlio({ dry });
  const boards = await scanBoards({ dry });
  console.log("새 공고 감지", JSON.stringify({ ...result, plan: undefined }));
  console.log("기관 게시판", JSON.stringify({ ...boards, plan: undefined }));
  revalidatePath("/admin/proposals");
  return Response.json({ ...result, boards });
}
