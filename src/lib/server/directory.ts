import "server-only";
import { plainOrg } from "../../../scripts/lib/alio-core.mjs";
import directoryJson from "@/data/generated/directory.json";
import logos from "@/data/logos.json";
import { COMPANIES } from "../data";
import type { Company } from "../types";

/**
 * 공공기관 명부 — 알리오(alio.go.kr)에 공시되는 기관 가운데 만들 때(2026-12-25) 사이트에 없던 281곳의 이름·소개·로고.
 * 로고는 알리오에 기관이 올린 공식 로고라 public/logos 와 logos.json 에 미리 들어 있어요.
 * 그래서 처음 보는 기관의 공고가 떠도 기관 정보와 로고를 갖춰 바로 올릴 수 있어요 (alio-scan.ts · 새 기관 제안).
 */
export type DirectoryEntry = Pick<Company, "id" | "name" | "shortName" | "category" | "hq" | "description" | "homepage"> & {
  /** 비교용 이름 (plainOrg) */
  org: string;
};

const DIRECTORY = new Map((directoryJson as DirectoryEntry[]).map((d) => [d.org, d]));

/** 잡알리오에 적는 이름이 사이트 이름과 다른 기관 */
const ALIAS: Record<string, string> = { 서울올림픽기념국민체육진흥공단: "kspo", 중소기업은행: "ibk" };

const registered = new Map(COMPANIES.map((c) => [plainOrg(c.name), c.id]));

/** 기관 이름 → 사이트에 이미 있는 기관 id */
export function registeredId(name: string): string | null {
  const key = plainOrg(name);
  return registered.get(key) ?? ALIAS[key] ?? null;
}

/** 기관 이름 → 명부에 있는 기관 (사이트에는 아직 없을 수 있어요) */
export function directoryEntry(name: string): DirectoryEntry | undefined {
  return DIRECTORY.get(plainOrg(name));
}

/** 공식 로고가 이미 준비된 기관인지 */
export const hasReadyLogo = (id: string) => id in logos;
