"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Bean, METHODS, STALE, age, distance, freshness, parseDate } from "@/lib/engine";
import { beanImg } from "@/data/images";
import BeanImage from "@/components/BeanImage";
import FreshnessBadge from "@/components/FreshnessBadge";
import { useProfile } from "@/lib/profile";

const TASTES = [
  { key: "bright", label: "산뜻한 산미", test: (b: Bean) => b.acidity >= 4 },
  { key: "balanced", label: "고소한 밸런스", test: (b: Bean) => b.acidity <= 3 && b.body <= 3 },
  { key: "body", label: "묵직한 바디", test: (b: Bean) => b.body >= 4 },
];
const SORTS = { rec: "추천순", roast: "로스팅 최신순", price: "낮은 가격순" } as const;

export default function BeanExplorer({ beans, today }: { beans: Bean[]; today: string }) {
  const t = parseDate(today);
  const { profile: BASE, saved } = useProfile();
  const [q, setQ] = useState("");
  const [taste, setTaste] = useState<string | null>(null);
  const [method, setMethod] = useState<string | null>(null);
  const [decaf, setDecaf] = useState(false);
  const [sort, setSort] = useState<keyof typeof SORTS>("rec");

  const list = useMemo(() => {
    const f = beans.filter((b) =>
      (!q || [b.name, b.origin, ...(b.notes ?? [])].join(" ").includes(q.trim())) &&
      (!taste || TASTES.find((x) => x.key === taste)!.test(b)) &&
      (!method || b.methods.includes(method)) &&
      (decaf ? b.decaf : true));
    const key = (b: Bean) => (sort === "rec" ? distance(BASE, b) : sort === "roast" ? age(b, t) : b.price_per_200g);
    // 선택할 수 없는 원두(오래됨·미래 로스팅·재고 200g 미만)는 뒤로
    const off = (b: Bean) => { const d = age(b, t); return d < 0 || d > STALE || b.stock_g < 200 ? 1 : 0; };
    return f.sort((a, b) => off(a) - off(b) || key(a) - key(b));
  }, [beans, q, taste, method, decaf, sort, t, BASE]);

  const reset = () => { setQ(""); setTaste(null); setMethod(null); setDecaf(false); };

  return (
    <main>
      <header className="topbar"><h1 className="h1">원두 탐색</h1><Link className="caption" href="/origins">🌍 산지별로 보기 ›</Link></header>
      <div className="section" style={{ marginTop: 0 }}>
        <input className="input" type="search" placeholder="원두명·원산지·향미 검색" value={q} onChange={(e) => setQ(e.target.value)} aria-label="원두 검색" />
        <div className="chips" role="group" aria-label="맛 필터">
          {TASTES.map((x) => (
            <button key={x.key} className="chip-btn" aria-pressed={taste === x.key} onClick={() => setTaste(taste === x.key ? null : x.key)}>{x.label}</button>
          ))}
          <button className="chip-btn" aria-pressed={decaf} onClick={() => setDecaf(!decaf)}>디카페인</button>
        </div>
        <div className="chips" role="group" aria-label="추출 방식">
          {Object.keys(METHODS).map((m) => (
            <button key={m} className="chip-btn" aria-pressed={method === m} onClick={() => setMethod(method === m ? null : m)}>{m}</button>
          ))}
        </div>
        <div className="section-head" style={{ marginTop: 16 }}>
          <span className="caption">{list.length}개 원두</span>
          <select className="select-sm" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} aria-label="정렬">
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>

        {list.length === 0 ? (
          <div className="card empty">
            <p className="h2">조건에 맞는 원두가 없어요</p>
            <p className="caption">필터를 줄이거나 다른 추출 방식을 골라 보세요.</p>
            <button className="btn btn-ghost" onClick={reset}>필터 초기화</button>
          </div>
        ) : (
          <ul className="bean-grid">
            {list.map((b) => {
              const d = age(b, t);
              const out = d < 0 || d > STALE ? freshness(d) : b.stock_g < 200 ? `재고 ${b.stock_g}g · 200g 구성 불가` : null;
              return (
                <li key={b.id}>
                  <Link href={`/beans/${b.id}`} className="bean-card">
                    <BeanImage file={beanImg(b.id)} label={b.origin ?? b.name} />
                    <div style={{ padding: "10px 2px 0" }}>
                      <p style={{ fontWeight: 600 }}>{b.name}{b.decaf && <span className="chip" style={{ marginLeft: 6 }}>디카페인</span>}</p>
                      <p className="caption">{b.origin} · {b.process} · {b.notes?.join(", ")}</p>
                      <p style={{ fontWeight: 700, marginTop: 4 }}>{b.price_per_200g.toLocaleString()}원 <span className="caption">/ 200g</span></p>
                      <div style={{ marginTop: 6 }}><FreshnessBadge label={freshness(d)} /></div>
                      {out && <p className="caption" style={{ color: "var(--rose-500)", marginTop: 4 }}>선택 불가: {out}</p>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <p className="caption" style={{ marginTop: 16 }}>추천순은 {saved ? "내 취향" : "기본 취향"}(산미 {BASE.acidity}·바디 {BASE.body}·쓴맛 {BASE.bitter}) 기준이에요.{!saved && " 취향 진단을 하면 내 취향 기준으로 바뀌어요."}</p>
      </div>
    </main>
  );
}
