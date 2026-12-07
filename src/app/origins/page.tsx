import Link from "next/link";
import { ORIGINS, REGIONS } from "@/data/origins";
import { getBeans } from "@/lib/beans";

export const dynamic = "force-dynamic";
export const metadata = { title: "세계 산지 탐험" };

export default async function OriginsPage() {
  const beans = await getBeans();
  const byOrigin = (o: string) => beans.filter((b) => b.origin === o);
  return (
    <main>
      <header className="topbar page-head"><h1 className="h1">산지 탐험</h1></header>
      <section className="section" style={{ marginTop: 0 }}>
        <p className="caption">커피는 적도를 따라 띠처럼 이어진 “커피 벨트”에서 자라요. 산지마다 흙·고도·가공 방식이 달라 맛도 달라져요. 지역을 골라 둘러보세요.</p>
        <nav className="chips" aria-label="지역">{REGIONS.map((r) => <a key={r} className="chip-btn" href={`#${encodeURIComponent(r)}`}>{r}</a>)}</nav>
      </section>
      {REGIONS.map((r) => (
        <section key={r} id={encodeURIComponent(r)} className="section">
          <h2 className="h2" style={{ marginBottom: 12 }}>{r}</h2>
          <ul className="origin-list">
            {Object.entries(ORIGINS).filter(([, v]) => v.region === r).map(([name, o]) => {
              const list = byOrigin(name);
              return (
                <li key={name} className="card origin-card">
                  <div className="section-head" style={{ marginBottom: 4 }}><strong className="h2">{name}</strong><span className="caption">{o.altitude} · 수확 {o.harvest}</span></div>
                  <p className="caption" style={{ color: "var(--roast-700)", fontWeight: 600 }}>{o.taste}</p>
                  <p style={{ fontSize: 14, marginTop: 4 }}>{o.story}</p>
                  <div className="chips" style={{ marginTop: 8 }}>
                    {list.length ? list.map((b) => <Link key={b.id} className="chip-btn" href={`/beans/${b.id}`}>{b.name} ›</Link>) : <span className="caption">지금은 이 산지 원두가 없어요</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="notice">산지 설명은 일반적인 특징이에요. 같은 나라라도 농장·품종·가공·로스팅에 따라 맛은 달라질 수 있어요.</p>
    </main>
  );
}
