/** 글쓰기 표에 찍는 도장 — 사람이 화면에서 누르거나 입력했을 때만 브라우저가 찍어요 (components/board/FormSeal) */
export function sealOf(token: string): string {
  let h = 7;
  for (let i = token.length - 1; i >= 0; i--) h = (Math.imul(h, 31) + token.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
