import { notFound } from "next/navigation";
import Link from "next/link";
import { todayKST } from "@/lib/demo";
import { getBean, beanStats, myRatings } from "@/lib/beans";
import { currentUser } from "@/lib/session";
import { hasDb } from "@/lib/db";
import RateBean from "./RateBean";
import { ORIGINS } from "@/data/origins";
import { guideByMethod } from "@/data/guides";
import { STALE, age, freshness } from "@/lib/engine";
import { beanImg } from "@/data/images";
import BeanImage from "@/components/BeanImage";
import FreshnessBadge from "@/components/FreshnessBadge";
import BeanOptions from "./BeanOptions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const b = await getBean((await params).id);
  return b ? { title: b.name, description: `${b.origin} ${b.region} · ${b.notes?.join(", ")} · ${b.desc}` } : {};
}

function TasteBar({ label, v }: { label: string; v: number }) {
  return (
    <div className="taste-row">
      <span>{label}</span>
      <span className="taste-track" role="meter" aria-valuemin={1} aria-valuemax={5} aria-valuenow={v} aria-label={`${label} ${v}점`}>
        {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= v ? "on" : ""} />)}
      </span>
      <span className="caption">{v}/5</span>
    </div>
  );
}

export default async function BeanDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const today = todayKST();
  const b = await getBean(id);
  if (!b || !b.active) notFound();
  const user = await currentUser();
  const stats = hasDb() ? await beanStats(b.id!) : { avg: 0, count: 0 };
  const mine = user ? (await myRatings(user.id)).find((r) => r.bean_id === b.id) ?? null : null;
  const d = age(b, today);
  const blocked = d < 0 || d > STALE ? freshness(d) : null;

  return (
    <main>
      <header className="topbar"><Link href="/beans" aria-label="원두 탐색으로 돌아가기">‹ 원두 탐색</Link></header>
      <div className="detail-layout">
      <div className="detail-media"><BeanImage file={beanImg(b.id)} label={`${b.name} · ${b.origin}`} className="detail-img" /></div>
      <div className="detail-body">
      <section className="section" style={{ marginTop: 20 }}>
        <h1 className="h1">{b.name}</h1>
        <div className="chips" style={{ marginTop: 8 }}>{b.notes?.map((n) => <span key={n} className="chip">{n}</span>)}</div>
        <p style={{ marginTop: 12 }}>{b.desc}</p>
      </section>

      <section className="section">
        <dl className="card info-list">
          <div><dt>원산지</dt><dd>{b.origin} · {b.region}</dd></div>
          <div><dt>가공 방식</dt><dd>{b.process}</dd></div>
          <div><dt>로스터리</dt><dd>{b.roaster}</dd></div>
          <div><dt>로스팅일</dt><dd>{b.roasted} (로스팅 후 {d}일) <FreshnessBadge label={freshness(d)} /></dd></div>
          <div><dt>추출 방식</dt><dd>{b.methods.join(", ")}</dd></div>
        </dl>
      </section>

      {ORIGINS[b.origin ?? ""] && <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>산지 이야기 · {b.origin}</h2>
        <div className="card">
          <p>{ORIGINS[b.origin!].story}</p>
          {b.origin !== "블렌드" && <p className="caption" style={{ marginTop: 8 }}>재배 고도 {ORIGINS[b.origin!].altitude} · 수확 {ORIGINS[b.origin!].harvest} · {b.process} 가공</p>}
        </div>
      </section>}

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>이렇게 내려 보세요</h2>
        <div className="chips" style={{ marginTop: 0 }}>{b.methods.map((m) => { const g = guideByMethod(m); return g ? <Link key={m} className="chip-btn" href={`/guide/${g.slug}`}>{m} 레시피 ›</Link> : null; })}</div>
      </section>

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>맛 프로필</h2>
        <div className="card">
          <TasteBar label="산미" v={b.acidity} />
          <TasteBar label="바디" v={b.body} />
          <TasteBar label="쓴맛" v={b.bitter} />
        </div>
      </section>

      <BeanOptions bean={b} blocked={blocked} />
      <RateBean beanId={b.id!} stats={stats} mine={mine} loggedIn={!!user} />
      </div>
      </div>
    </main>
  );
}
