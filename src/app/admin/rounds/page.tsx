import Link from "next/link";
import { requireAdmin } from "../guard";
import { todayKST } from "@/lib/demo";
import { iso } from "@/lib/engine";
import { dueRounds } from "@/lib/billing";
import { fmtDate } from "@/lib/format";
import RoundRow from "./RoundRow";

export const dynamic = "force-dynamic";
export const metadata = { title: "회차 결제·발송" };

export default async function RoundsPage() {
  await requireAdmin("/admin/rounds");
  const today = iso(todayKST());
  const rows = await dueRounds(today, 3);
  return (
    <main>
      <header className="topbar"><Link href="/admin">‹ 운영자</Link><span className="h2">회차 결제·발송</span><span /></header>
      <section className="section" style={{ marginTop: 0 }}>
        <p className="test-badge">테스트 모드 · 실제 결제·택배 접수는 일어나지 않아요</p>
        <p className="caption" style={{ marginTop: 8 }}>배송일이 3일 안에 다가온 구독이에요. ‘결제·송장 발급’을 누르면 등록된 테스트 카드로 결제하고 TEST- 송장번호를 만들어요. 같은 회차는 두 번 결제되지 않아요.</p>
      </section>
      <section className="section">
        {rows.length === 0 ? <div className="card empty"><p>3일 안에 배송할 구독이 없어요.</p></div> : (
          <ul className="round-list">
            {rows.map((r) => (
              <li key={r.id} className="card">
                <div className="section-head"><strong>#{r.id} · {r.round}회차 · {fmtDate(r.next_date)}</strong><Link className="caption" href={`/subscription/${r.id}`}>상세 ›</Link></div>
                <p className="caption ellipsis">{r.email ?? "-"} · {r.method ?? "결제 수단 없음"}</p>
                <RoundRow id={r.id} round={r.round} pay={r.pay} tracking={r.tracking_no} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
