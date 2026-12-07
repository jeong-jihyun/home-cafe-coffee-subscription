import Link from "next/link";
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
  const [addr, ratings] = await Promise.all([getAddress(user.id), myRatings(user.id)]);
  return (
    <main>
      <header className="topbar"><Link href="/subscription">‹ 나의 구독</Link><span className="h2">새 구독</span><span /></header>
      <Builder initialType={sp.type === "curated" || sp.type === "bundle" ? sp.type : "fixed"} initialCollection={sp.collection ?? null} ratings={ratings.map((r) => ({ bean_id: r.bean_id, score: r.score }))} beans={await getBeans()} today={today} first={firstSelectable(today)} hasAddress={!!addr} />
    </main>
  );
}
