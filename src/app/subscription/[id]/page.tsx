import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { events, getProfile, getSub } from "@/lib/store";
import { demoBeans, todayKST } from "@/lib/demo";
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
  const beans = demoBeans();
  const profile = (await getProfile(user.id)) ?? DEFAULT_PROFILE;
  const picked = beansFor(sub, beans, profile, today);
  return (
    <main>
      <header className="topbar"><Link href="/subscription">‹ 나의 구독</Link></header>
      <Manage sub={sub} beans={beans} picked={picked.map((b) => b.name)} price={pricing(picked, sub.grams)}
        canChange={canChange(sub, today)} first={firstSelectable(today)} history={await events(sub.id!)} created={!!created} />
    </main>
  );
}
