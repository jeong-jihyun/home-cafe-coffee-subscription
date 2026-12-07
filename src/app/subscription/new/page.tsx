import Link from "next/link";
import { getPaymentMethod } from "@/lib/billing";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { getAddress } from "@/lib/store";
import { todayKST } from "@/lib/demo";
import { getBeans, myRatings } from "@/lib/beans";
import { iso } from "@/lib/engine";
import { firstSelectable } from "@/lib/subscription";
import Builder from "./Builder";

export const dynamic = "force-dynamic";

export default async function NewSubscription({ searchParams }: { searchParams: Promise<{ type?: string; collection?: string }> }) {
  const sp = await searchParams;
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/subscription/new${sp.collection ? `?type=curated&collection=${sp.collection}` : ""}`)}`);
  const today = iso(todayKST());
  const [addr, ratings, pay] = await Promise.all([getAddress(user.id), myRatings(user.id), getPaymentMethod(user.id)]);
  return (
    <main>
      <header className="topbar page-head sub-new-head"><Link className="caption back-link" href="/subscription">‹ 나의 구독</Link><h1 className="h1">새 구독 만들기</h1><p className="page-sub">방식과 원두, 받는 주기를 고르면 오른쪽에서 금액과 일정을 바로 보여 드려요</p></header>
      <Builder initialType={sp.type === "curated" || sp.type === "bundle" ? sp.type : "fixed"} initialCollection={sp.collection ?? null} ratings={ratings.map((r) => ({ bean_id: r.bean_id, score: r.score }))} beans={await getBeans()} today={today} first={firstSelectable(today)} hasAddress={!!addr} payLabel={pay?.label ?? null} />
    </main>
  );
}
