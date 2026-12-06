import Link from "next/link";
import { recommend, freshness, age, DISCLAIMER, Profile } from "@/lib/engine";
import { demoBeans, todayKST } from "@/lib/demo";
import BeanImage from "@/components/BeanImage";
import { beanImg } from "@/data/images";
import FreshnessBadge from "@/components/FreshnessBadge";

export const dynamic = "force-dynamic";

// 취향 진단 전 기본 프로필(3단계에서 고객 프로필로 대체)
const DEFAULT_PROFILE: Profile = { acidity: 4, body: 2, bitter: 2, method: "핸드드립", cycle: "2주", grams: 200 };

function greeting() {
  const h = new Date(Date.now() + 9 * 3600000).getUTCHours();
  return h < 11 ? "좋은 아침이에요 ☀️" : h < 17 ? "좋은 오후예요" : "편안한 저녁이에요";
}

export default function Home() {
  const today = todayKST();
  const beans = demoBeans(today);
  const { recs } = recommend(DEFAULT_PROFILE, beans, today, 1);
  const pick = recs[0];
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

      {pick && (
        <div className="hero" style={{ marginTop: 20 }}>
          <span className="hero-tag">★ 이번 달의 추천</span>
          <strong className="h1">{pick.name}</strong>
          <span>{pick.bean.notes?.join(" · ")}</span>
          <span style={{ fontSize: 13, opacity: 0.9 }}>추천 이유: {pick.reasons.slice(0, 2).join(", ")}</span>
          <Link className="btn btn-block" href={`/beans/${pick.bean.id}`}>이번 원두 만나보기 ›</Link>
        </div>
      )}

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
