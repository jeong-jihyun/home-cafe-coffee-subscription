import Link from "next/link";
import { requireAdmin } from "./guard";
import { getBeans, roastPlan } from "@/lib/beans";
import { q } from "@/lib/db";
import { age, freshness } from "@/lib/engine";
import { todayKST } from "@/lib/demo";
import { won } from "@/lib/format";
import FreshnessBadge from "@/components/FreshnessBadge";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin("/admin");
  const today = todayKST();
  const [beans, plan, counts] = await Promise.all([
    getBeans({ all: true }), roastPlan(14),
    q<{ status: string; n: number }>(`select status, count(*)::int as n from subscriptions group by status`),
  ]);
  const name = Object.fromEntries(beans.map((b) => [b.id, b.name]));
  const c = Object.fromEntries(counts.map((x) => [x.status, x.n]));
  return (
    <main>
      <header className="topbar"><h1 className="h1">운영자</h1><span style={{ display: "flex", gap: 8 }}><Link className="btn btn-ghost" href="/admin/rounds">회차 결제·발송</Link><Link className="btn btn-primary" href="/admin/beans/new">+ 원두 등록</Link></span></header>
      <section className="section" style={{ marginTop: 0 }}>
        <div className="grid2">
          <div className="card"><p className="caption">진행 중 구독</p><p className="h1">{c.active ?? 0}</p></div>
          <div className="card"><p className="caption">일시정지 · 해지</p><p className="h1">{c.paused ?? 0} · {c.canceled ?? 0}</p></div>
        </div>
      </section>

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>로스팅 계획 (앞으로 14일 배송분)</h2>
        <div className="card">
          {plan.length === 0 ? <p className="caption">14일 안에 배송할 구독이 없어요.</p> : (
            <table className="admin-table"><thead><tr><th>원두</th><th>필요 용량</th><th>배송 건수</th></tr></thead>
              <tbody>{plan.map((p) => <tr key={p.bean_id}><td>{name[p.bean_id] ?? p.bean_id}</td><td>{p.grams.toLocaleString()}g</td><td>{p.deliveries}건</td></tr>)}</tbody></table>
          )}
          <p className="caption" style={{ marginTop: 8 }}>추천형은 회차마다 원두가 바뀌어 한 줄로 따로 셉니다. 결제·택배는 테스트 모드라 신청 기준 수치예요.</p>
        </div>
      </section>

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>원두 · 재고 ({beans.length}종)</h2>
        <div className="card table-wrap">
          <table className="admin-table">
            <thead><tr><th>원두</th><th>로스팅일</th><th>재고</th><th>200g</th><th></th></tr></thead>
            <tbody>{beans.map((b) => (
              <tr key={b.id} className={b.active ? "" : "off"}>
                <td><strong>{b.name}</strong>{!b.active && <span className="caption"> · 숨김</span>}{b.stock_g < 200 && <div className="caption" style={{ color: "var(--rose-500)" }}>재고 부족</div>}</td>
                <td>{b.roasted}<div><FreshnessBadge label={freshness(age(b, today))} /></div></td>
                <td>{b.stock_g.toLocaleString()}g</td>
                <td>{won(b.price_per_200g)}</td>
                <td><Link className="caption" href={`/admin/beans/${b.id}`} style={{ textDecoration: "underline" }}>수정</Link></td>
              </tr>))}</tbody>
          </table>
        </div>
        <p className="caption" style={{ marginTop: 8 }}>로스팅 후 45일이 지나거나 재고가 부족한 원두는 고객 추천에서 자동으로 빠지고, 그 이유가 함께 표시돼요.</p>
      </section>
    </main>
  );
}
