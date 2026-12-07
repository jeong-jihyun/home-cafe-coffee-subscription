import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { getAddress } from "@/lib/store";
import { todayKST } from "@/lib/demo";
import { getBeans } from "@/lib/beans";
import { iso } from "@/lib/engine";
import { firstSelectable } from "@/lib/subscription";
import Builder from "./Builder";

export const dynamic = "force-dynamic";

export default async function NewSubscription() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/subscription/new");
  const today = iso(todayKST());
  const addr = await getAddress(user.id);
  return (
    <main>
      <header className="topbar"><Link href="/subscription">‹ 나의 구독</Link><span className="h2">새 구독</span><span /></header>
      <Builder beans={await getBeans()} today={today} first={firstSelectable(today)} hasAddress={!!addr} />
    </main>
  );
}
