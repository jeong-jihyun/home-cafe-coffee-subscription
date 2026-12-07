import Link from "next/link";
import { GUIDES } from "@/data/guides";
import BeanImage from "@/components/BeanImage";

export const metadata = { title: "추출 가이드" };

export default function GuidePage() {
  return (
    <main>
      <header className="topbar page-head"><h1 className="h1">추출 가이드</h1></header>
      <section className="section" style={{ marginTop: 0 }}>
        <p className="caption" style={{ marginBottom: 12 }}>집에 있는 도구로 원두 맛을 제대로 끌어내는 방법이에요. 처음엔 레시피대로, 익숙해지면 취향대로 조절해 보세요.</p>
        <ul className="guide-list">
          {GUIDES.map((g) => (
            <li key={g.slug}><Link href={`/guide/${g.slug}`} className="card guide-card">
              <BeanImage file={`guide-${g.slug}.jpg`} label={g.method} className="collection-img" style={{ aspectRatio: "16/9" }} />
              <strong className="h2">{g.method}</strong>
              <span className="caption">{g.summary}</span>
              <span className="guide-meta"><span className="chip">{g.ratio}</span><span className="chip">{g.grind.split("(")[0]}</span><span className="chip">{g.time}</span></span>
            </Link></li>
          ))}
        </ul>
      </section>
    </main>
  );
}
