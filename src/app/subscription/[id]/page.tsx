import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { events, getProfile, getSub } from "@/lib/store";
import { todayKST } from "@/lib/demo";
import { getBeans, myRatings } from "@/lib/beans";
import { DEFAULT_PROFILE, checkProfile, iso } from "@/lib/engine";
import { beansFor, canChange, canGuarantee, firstSelectable, nextRound, pricing } from "@/lib/subscription";
import { collectionById } from "@/data/collections";
import Manage from "./Manage";

export const dynamic = "force-dynamic";

export default async function SubDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const { created } = await searchParams;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/subscription/${id}`);
  const today = iso(todayKST());
  const sub = await getSub(user.id, Number(id), today); // 남의 구독이면 null
  if (!sub) notFound();
  const beans = await getBeans();
  const ratings = await myRatings(user.id);
  const col = collectionById(sub.collection);
  const saved = await getProfile(user.id);
  const profile = saved && checkProfile(saved).length === 0 ? saved : DEFAULT_PROFILE; // 저장된 취향이 망가져 있어도 화면이 깨지지 않게
  const picked = beansFor(sub, beans, profile, today, ratings, col?.match);
  return (
    <main>
      <header className="topbar"><Link href="/subscription">‹ 나의 구독</Link></header>
      <Manage sub={sub} beans={beans} picked={picked.map((b) => b.name)} price={pricing(picked, sub.grams, nextRound(sub), !!sub.next_free)} collectionTitle={col ? col.title : null} canGuarantee={canGuarantee(sub)}
        canChange={canChange(sub, today)} first={firstSelectable(today)} history={await events(sub.id!)} created={!!created} />
    </main>
  );
}
