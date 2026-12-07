import Link from "next/link";
import { findShipment } from "@/lib/billing";
import { CARRIERS, track } from "@/lib/shipping";

export const dynamic = "force-dynamic";
export const metadata = { title: "배송 조회" };

const kst = (iso: string) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  const { no = "" } = await searchParams;
  const ship = no ? await findShipment(no) : null;
  const t = ship ? track(ship.shipped_at, new Date()) : null;
  return (
    <main>
      <header className="topbar page-head"><h1 className="h1">배송 조회</h1><p className="page-sub">송장번호로 원두가 어디쯤 오고 있는지 확인해요</p></header>
      <section className="section track-page">
        <form className="card track-form" action="/track">
          <label>송장번호<input className="input" name="no" defaultValue={no} placeholder="TEST-00001001" autoComplete="off" /></label>
          <button className="btn btn-primary" type="submit">조회</button>
        </form>
        <p className="test-badge" style={{ marginTop: 10 }}>테스트 모드 · TEST-로 시작하는 테스트 송장만 조회돼요</p>

        {no && !ship && <div className="card empty" style={{ marginTop: 16 }}><p>송장번호를 찾지 못했어요.</p><p className="caption">번호를 다시 확인해 주세요. 구독 상세 &gt; 결제·배송 내역에서 볼 수 있어요.</p></div>}

        {ship && t && (
          <div className="card track-result">
            <div className="section-head"><strong className="h2">{t.status}</strong><span className={`pay-state ${t.delivered ? "pay-paid" : ""}`}>{t.delivered ? "도착" : "배송 중"}</span></div>
            <p className="caption ellipsis">{CARRIERS[ship.carrier] ?? ship.carrier} · {ship.tracking_no} · {ship.round}회차 원두</p>
            <ol className="track" style={{ marginTop: 14 }}>{t.events.map((e) => <li key={e.label} data-done={e.done}>{e.label}</li>)}</ol>
            <ul className="track-log">
              {[...t.events].reverse().map((e) => (
                <li key={e.label} data-done={e.done}><span>{e.label}</span><span className="caption">{e.done ? kst(e.at) : `예정 ${kst(e.at)}`}</span></li>
              ))}
            </ul>
          </div>
        )}
        <p className="caption" style={{ marginTop: 16 }}><Link href="/subscription">나의 구독으로 ›</Link></p>
      </section>
    </main>
  );
}
