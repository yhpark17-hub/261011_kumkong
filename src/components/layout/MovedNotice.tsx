"use client";

import { X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { MOVED_FLAG } from "@/lib/site-move";

/**
 * 옛 주소(kumkong.vercel.app)에서 넘어온 사람에게만 — 새 주소 안내 띠 (lib/site-move.ts)
 * 닫을 때까지 이 탭에서 보이고, 닫으면 다시 뜨지 않아요.
 */

const listeners = new Set<() => void>();

function readFlag(): boolean {
  try {
    return sessionStorage.getItem(MOVED_FLAG) === "1";
  } catch {
    return false;
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function close() {
  try {
    sessionStorage.removeItem(MOVED_FLAG);
  } catch {
    /* 저장소를 못 쓰면 이번 화면에서만 닫힘 */
  }
  listeners.forEach((fn) => fn());
}

export function MovedNotice() {
  const open = useSyncExternalStore(subscribe, readFlag, () => false);
  if (!open) return null;
  return (
    <div
      role="status"
      data-app-hide
      className="fixed inset-x-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-start gap-2 rounded-2xl border border-hairline bg-canvas py-3 pr-2 pl-4 shadow-level-2 md:bottom-6"
    >
      <p className="flex-1 py-1 text-[14px] leading-6 text-ink">
        금콩 주소가 <b className="font-bold text-brand-text">www.kumkong.com</b> 으로 바뀌었어요. 관심 기관·읽은 글은 그대로
        옮겨 왔어요. 즐겨찾기도 새 주소로 바꿔 주세요.
      </p>
      <button
        type="button"
        onClick={close}
        aria-label="안내 닫기"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-mute transition-colors hover:text-ink"
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );
}
