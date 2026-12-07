"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Bean, METHODS, STALE, age, distance, enName, freshness, matchPct, parseDate } from "@/lib/engine";
import { beanImg } from "@/data/images";
import BeanImage from "@/components/BeanImage";
import FreshnessBadge, { shortFresh } from "@/components/FreshnessBadge";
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
    return f.sort((a, b) => key(a) - key(b));
  }, [beans, q, taste, method, decaf, sort, t, BASE]);

  const isOff = (b: Bean) => { const d = age(b, t); return d < 0 || d > STALE || b.stock_g < 200; };
  // 추천순일 때는 '잘 맞는 원두 / 새로운 맛 / 지금은 선택 불가'로 묶어서 보여 준다(그냥 나열하지 않게)
  const groups = sort === "rec"
    ? [
        { title: "내 취향과 잘 맞아요", desc: "취향 일치 80% 이상", items: list.filter((b) => !isOff(b) && matchPct(distance(BASE, b)) >= 80) },
        { title: "새로운 맛에 도전해 보세요", desc: "평소 취향과 조금 다른 원두", items: list.filter((b) => !isOff(b) && matchPct(distance(BASE, b)) < 80) },
        { title: "지금은 선택할 수 없어요", desc: "신선도나 재고 때문에 잠시 쉬는 원두", items: list.filter(isOff) },
      ]
    : [{ title: "전체", desc: "", items: list }];

  const card = (b: Bean) => {
    const d = age(b, t);
    const out = d < 0 || d > STALE ? shortFresh(freshness(d)) : b.stock_g < 200 ? `재고 ${b.stock_g}g` : null;
    return (
      <li key={b.id}>
        <Link href={`/beans/${b.id}`} className="bean-card">
          <BeanImage file={beanImg(b.id)} label={b.origin ?? b.name} />
          <div style={{ padding: "10px 2px 0" }}>
            <p style={{ fontWeight: 600 }}>{b.name}</p>
            <p className="en-name">{enName(b.id)}</p>
            <p className="caption">{b.decaf ? "디카페인 · " : ""}{b.origin} · {b.notes?.join(", ")}</p>
            <p style={{ fontWeight: 700, marginTop: 4 }}>{b.price_per_200g.toLocaleString()}원 <span className="caption">/ 200g</span></p>
            <div style={{ marginTop: 6 }}>{out ? <span className="badge bad">✕ 선택 불가 · {out}</span> : <span className="badge-row"><FreshnessBadge label={freshness(d)} /><span className="match" title="취향 일치도">{matchPct(distance(BASE, b))}%</span></span>}</div>
          </div>
        </Link>
      </li>
    );
  };

  const reset = () => { setQ(""); setTaste(null); setMethod(null); setDecaf(false); };

  return (
    <main>
      <header className="topbar page-head"><h1 className="h1">원두 탐색</h1><p className="page-sub">세계 26개 산지에서 온 {beans.length}가지 원두, 내 취향과 얼마나 맞는지 함께 보여 드려요</p><Link className="caption" href="/origins">산지별로 보기 ›</Link></header>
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
          groups.map((g) => g.items.length > 0 && (
            <section key={g.title} className="bean-section">
              {groups.length > 1 && <><h2 className="h2">{g.title} <span className="caption">{g.items.length}</span></h2><span className="caption">{g.desc}</span></>}
              <ul className="bean-grid">{g.items.map(card)}</ul>
            </section>
          ))
        )}
        <p className="caption" style={{ marginTop: 16 }}>% 는 취향 일치도예요. 추천순은 {saved ? "내 취향" : "기본 취향"}(산미 {BASE.acidity}·바디 {BASE.body}·쓴맛 {BASE.bitter}) 기준이에요.{!saved && " 취향 진단을 하면 내 취향 기준으로 바뀌어요."}</p>
      </div>
    </main>
  );
}
