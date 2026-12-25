import { connection } from "next/server";
import { getCompany } from "@/lib/data";
import { todayKST } from "@/lib/date";
import { newPostings } from "@/lib/postings";
import { NewPostingsBand, type BandPosting } from "./NewPostingsBand";

/** 새로 뜬 채용 공고 — 채용 캘린더 머리 아래, 한 건씩 넘어가는 띠 (움직임·목록은 NewPostingsBand) */
export async function NewPostingsTicker() {
  await connection();
  const items = newPostings(todayKST()).flatMap((p): BandPosting[] => {
    const c = getCompany(p.companyId);
    return c ? [{ ...p, company: { id: c.id, shortName: c.shortName, avatar: c.avatar, logo: c.logo } }] : [];
  });
  return items.length ? <NewPostingsBand items={items} /> : null;
}

export function NewPostingsTickerSkeleton() {
  return (
    <div aria-hidden className="mx-auto max-w-[1200px] px-4 pt-4 md:px-6 md:pt-6">
      <div className="card h-[110px] md:h-[66px] md:rounded-full lg:h-[54px]" />
    </div>
  );
}
