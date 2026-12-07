import Link from "next/link";
import { freshness, age, iso, DISCLAIMER } from "@/lib/engine";
import HomePick from "@/components/HomePick";
import { todayKST } from "@/lib/demo";
import { getBeans } from "@/lib/beans";
import BeanImage from "@/components/BeanImage";
import { beanImg } from "@/data/images";
import FreshnessBadge from "@/components/FreshnessBadge";

export const dynamic = "force-dynamic";

function greeting() {
  const h = new Date(Date.now() + 9 * 3600000).getUTCHours();
  return h < 11 ? "좋은 아침이에요 ☀️" : h < 17 ? "좋은 오후예요" : "편안한 저녁이에요";
}

export default async function Home() {
  const today = todayKST();
  const beans = await getBeans();
  const popular = beans.filter((b) => age(b, today) >= 0 && age(b, today) <= 45);

  return (
    <main>
      <header className="topbar">
        <span className="logo">BEANLY</span>
      </header>

      <section className="section" style={{ marginTop: 4 }}>
        <p>{greeting()}</p>
        <h1 className="display" style={{ marginTop: 4 }}>오늘의 커피를<br />만나보세요</h1>
      </section>

      <HomePick beans={beans} today={iso(today)} />

      <section className="section">
        <div className="section-head">
          <h2 className="h2">지금 즐기기 좋은 원두</h2>
          <Link className="caption" href="/beans">더보기 ›</Link>
        </div>
        <div className="bean-row">
          {popular.map((b) => (
            <Link key={b.id} href={`/beans/${b.id}`} className="bean-mini">
              <BeanImage file={beanImg(b.id)} label={b.origin ?? b.name} />
              <p style={{ marginTop: 8, fontWeight: 600, fontSize: 14 }}>{b.name}</p>
              <p className="caption">{b.price_per_200g.toLocaleString()}원 / 200g</p>
              <FreshnessBadge label={freshness(age(b, today))} />
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="card" style={{ display: "flex", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <p className="h2">내 취향 찾기</p>
            <p className="caption">산미·바디·쓴맛을 고르면 맞는 원두를 골라 드려요.</p>
          </div>
          <Link className="btn btn-primary" href="/taste">시작</Link>
        </div>
      </section>

      <p className="notice">{DISCLAIMER}</p>
    </main>
  );
}
