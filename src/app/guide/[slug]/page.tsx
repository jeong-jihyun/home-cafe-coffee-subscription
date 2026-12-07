import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES, guideBySlug } from "@/data/guides";
import { getBeans } from "@/lib/beans";
import BeanImage from "@/components/BeanImage";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const g = guideBySlug((await params).slug);
  return g ? { title: `${g.method} 레시피`, description: `${g.summary} · ${g.ratio}, ${g.grind}, ${g.temp}, ${g.time}` } : {};
}

export default async function GuideDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = guideBySlug(slug);
  if (!g) notFound();
  const fits = (await getBeans()).filter((b) => b.methods.includes(g.method)).slice(0, 4);
  const others = GUIDES.filter((x) => x.slug !== slug);
  return (
    <main>
      <header className="topbar"><Link href="/guide">‹ 추출 가이드</Link></header>
      <div className="guide-top">
      <BeanImage file={`guide-${g.slug}.jpg`} label={g.method} className="detail-img guide-img" />
      <section className="section" style={{ marginTop: 20 }}>
        <h1 className="h1">{g.method}</h1>
        <p style={{ marginTop: 4 }}>{g.summary}</p>
        <dl className="recipe">
          {[["원두", g.dose], ["물", g.water], ["비율", g.ratio], ["분쇄", g.grind], ["온도", g.temp], ["시간", g.time]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </section>
      <section className="section">
        <h2 className="h2" style={{ marginBottom: 8 }}>준비물</h2>
        <div className="chips" style={{ marginTop: 0 }}>{g.tools.map((t) => <span key={t} className="chip">{t}</span>)}</div>
      </section>
      </div>
      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>순서</h2>
        <ol className="steps">{g.steps.map((s, i) => <li key={i}><span className="step-no">{i + 1}</span><span>{s}</span></li>)}</ol>
      </section>
      <section className="section">
        <div className="card"><p className="h2" style={{ marginBottom: 6 }}>맛 조절 팁</p><ul className="tips">{g.tips.map((t) => <li key={t}>{t}</li>)}</ul></div>
      </section>
      {fits.length > 0 && <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>{g.method}에 잘 맞는 원두</h2>
        <div className="chips" style={{ marginTop: 0 }}>{fits.map((b) => <Link key={b.id} className="chip-btn" href={`/beans/${b.id}`}>{b.name}</Link>)}</div>
      </section>}
      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>다른 추출 방법</h2>
        <div className="chips" style={{ marginTop: 0 }}>{others.map((x) => <Link key={x.slug} className="chip-btn" href={`/guide/${x.slug}`}>{x.method}</Link>)}</div>
      </section>
      <p className="notice">레시피는 일반적인 홈카페 기준이에요. 원두·기구·물에 따라 맛이 달라지니 조금씩 조절해 보세요.</p>
    </main>
  );
}
