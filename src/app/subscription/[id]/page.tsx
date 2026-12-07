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
import { getPaymentMethod, listPayments, listShipments } from "@/lib/billing";
import { CARRIERS, track } from "@/lib/shipping";
import { won } from "@/lib/format";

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
  const [pays, ships, method] = await Promise.all([listPayments(sub.id!), listShipments(sub.id!), getPaymentMethod(user.id)]);
  const now = new Date();
  const picked = beansFor(sub, beans, profile, today, ratings, col?.match);
  return (
    <main>
      <header className="topbar"><Link href="/subscription">‹ 나의 구독</Link></header>
      <Manage sub={sub} beans={beans} picked={picked.map((b) => b.name)} price={pricing(picked, sub.grams, nextRound(sub), !!sub.next_free)} collectionTitle={col ? col.title : null} canGuarantee={canGuarantee(sub)}
        canChange={canChange(sub, today)} first={firstSelectable(today)} history={await events(sub.id!)} created={!!created} />
      <section className="section billing">
        <div className="section-head"><h2 className="h2">결제·배송 내역</h2><span className="test-badge">테스트 모드</span></div>
        <div className="card">
          <p className="caption">결제 수단</p>
          <p><strong>{method ? method.label : "등록된 결제 수단이 없어요"}</strong> <Link className="caption" href="/my#pay">{method ? "변경 ›" : "등록 ›"}</Link></p>
        </div>
        {pays.length === 0 && <p className="caption" style={{ marginTop: 12 }}>아직 결제된 회차가 없어요. 배송 2일 전쯤 결제되고 송장번호가 생겨요.</p>}
        <ul className="ship-list">
          {pays.map((p) => {
            const sh = ships.find((x) => x.round === p.round);
            const t = sh ? track(sh.shipped_at, now) : null;
            return (
              <li key={p.id} className="card">
                <div className="section-head"><strong>{p.round}회차 · {won(p.amount)}</strong>
                  <span className={`pay-state pay-${p.status}`}>{p.status === "paid" ? "결제 완료" : p.status === "refunded" ? "환불됨" : "결제 실패"}</span></div>
                {p.status === "failed" && <p className="caption ellipsis">{p.message} · 결제 수단을 바꾸면 다시 시도해요</p>}
                {sh && t && (
                  <>
                    <div className="section-head" style={{ marginBottom: 0 }}><p className="caption ellipsis">{CARRIERS[sh.carrier] ?? sh.carrier} · 송장 {sh.tracking_no} · {t.status}</p><Link className="caption" style={{ flex: "none" }} href={`/track?no=${sh.tracking_no}`}>배송 조회 ›</Link></div>
                    <ol className="track">{t.events.map((e) => <li key={e.label} data-done={e.done}>{e.label}</li>)}</ol>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
