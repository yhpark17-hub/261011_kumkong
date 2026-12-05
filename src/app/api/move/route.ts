import { cookies } from "next/headers";
import { VOTER_COOKIE, VOTER_TOKEN } from "@/lib/site-move";

/**
 * 주소 이사 — 옛 주소에서 쓰던 필기 후기 '내 응답 고치기' 표시를 새 주소에도 심어요 (lib/site-move.ts).
 * 이 브라우저에 이미 표시가 있으면 그대로 둬요. 표시는 개인을 알아볼 수 없는 무작위 값이에요.
 */
export async function POST(req: Request) {
  const token = (await req.text()).trim();
  if (!VOTER_TOKEN.test(token)) return new Response(null, { status: 400 });
  const store = await cookies();
  if (!store.get(VOTER_COOKIE)) {
    store.set(VOTER_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return new Response(null, { status: 204 });
}
