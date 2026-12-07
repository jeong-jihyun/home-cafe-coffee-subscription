import Link from "next/link";
import { freshness, age, iso, DISCLAIMER } from "@/lib/engine";
import HomePick from "@/components/HomePick";
import { todayKST } from "@/lib/demo";
import { getBeans } from "@/lib/beans";
import BeanImage from "@/components/BeanImage";
import { beanImg } from "@/data/images";
import { COLLECTIONS } from "@/data/collections";
import { GUIDES } from "@/data/guides";
import { ORIGINS, REGIONS } from "@/data/origins";
import FreshnessBadge from "@/components/FreshnessBadge";

export const dynamic = "force-dynamic";

function greeting() {
  const h = new Date(Date.now() + 9 * 3600000).getUTCHours();
  return h < 11 ? "좋은 아침이에요 ☀️" : h < 17 ? "좋은 오후예요" : "편안한 저녁이에요";
}

export default async function Home() {
  const today = todayKST();
  const beans = await getBeans();
  const popular = beans.filter((b) => freshness(age(b, today)).startsWith("마시기") && b.stock_g >= 200).sort((a, b) => age(a, today) - age(b, today)).slice(0, 8); // 지금 마시기 좋은 것만, 최근 로스팅 순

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
          <h2 className="h2">지금 마시기 좋은 원두</h2>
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
        <div className="section-head"><h2 className="h2">스타일별 구독</h2><span className="caption">회차마다 취향에 맞춰 골라 드려요</span></div>
        <div className="collection-row">
          {COLLECTIONS.map((c) => (
            <Link key={c.id} href={`/subscription/new?type=curated&collection=${c.id}`} className="card collection-card">
              <BeanImage file={c.img} label={c.title} className="collection-img" /><strong>{c.title}</strong><span className="caption">{c.desc}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <Link href="/origins" className="card origin-banner">
          <BeanImage file="origins-map.jpg" label="세계 산지" className="origin-banner-img" />
          <span className="one-col"><strong className="h2">세계 산지 탐험</strong><span className="caption">아프리카·중남미·아시아 {Object.keys(ORIGINS).length - 1}개 산지, {beans.length}종 원두</span></span>
          <span className="region-cols">{REGIONS.map((r) => {
            const names = Object.entries(ORIGINS).filter(([, o]) => o.region === r).map(([n]) => n);
            return <span key={r} className="region-col"><strong>{r}</strong><span className="caption">{names.length}개 산지</span><span className="caption ellipsis">{names.slice(0, 4).join(" · ")}</span></span>;
          })}</span>
        </Link>
      </section>

      <section className="section">
        <div className="section-head"><h2 className="h2">추출 가이드</h2><Link className="caption" href="/guide">전체 ›</Link></div>
        <div className="collection-row guide-row">{GUIDES.map((g) => (
          <Link key={g.slug} href={`/guide/${g.slug}`} className="card collection-card">
            <BeanImage file={`guide-${g.slug}.jpg`} label={g.method} className="collection-img" /><strong>{g.method}</strong><span className="caption">{g.ratio} · {g.time}</span>
          </Link>))}</div>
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
