import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { events, getProfile, getSub } from "@/lib/store";
import { todayKST } from "@/lib/demo";
import { getBeans, myRatings } from "@/lib/beans";
import { iso } from "@/lib/engine";
import { DEFAULT_PROFILE } from "@/lib/profile";
import { beansFor, canChange, firstSelectable, pricing } from "@/lib/subscription";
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
  const disliked = (await myRatings(user.id)).filter((r) => r.score <= 2).map((r) => r.bean_id);
  const profile = (await getProfile(user.id)) ?? DEFAULT_PROFILE;
  const picked = beansFor(sub, beans, profile, today, disliked);
  return (
    <main>
      <header className="topbar"><Link href="/subscription">‹ 나의 구독</Link></header>
      <Manage sub={sub} beans={beans} picked={picked.map((b) => b.name)} price={pricing(picked, sub.grams)}
        canChange={canChange(sub, today)} first={firstSelectable(today)} history={await events(sub.id!)} created={!!created} />
    </main>
  );
}
