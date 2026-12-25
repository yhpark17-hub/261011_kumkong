"use client";

import { useEffect, useRef, useState } from "react";
import { sealOf } from "@/lib/form-seal";

const TOUCHES = ["pointerdown", "touchstart", "keydown", "input", "paste"] as const;

/** 자동 등록 프로그램 막기: 글쓰기 표 + 실제로 누르거나 입력했다는 도장 (보이지 않고, 쓰는 사람이 할 일은 없어요) */
export function FormSeal({ token }: { token: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    const form = ref.current?.form;
    if (!form || touched) return;
    const mark = (e: Event) => e.isTrusted && setTouched(true);
    TOUCHES.forEach((t) => form.addEventListener(t, mark, { passive: true }));
    return () => TOUCHES.forEach((t) => form.removeEventListener(t, mark));
  }, [touched]);
  return (
    <>
      <input ref={ref} type="hidden" name="ft" value={token} />
      <input type="hidden" name="fs" value={touched ? sealOf(token) : ""} />
    </>
  );
}
