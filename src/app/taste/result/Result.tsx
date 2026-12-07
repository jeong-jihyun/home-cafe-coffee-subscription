"use client";
import Link from "next/link";
import { Bean, DISCLAIMER, grindNote, iso, parseDate, recommend, schedule } from "@/lib/engine";
import { useProfile } from "@/lib/profile";
import { beanImg } from "@/data/images";
import BeanImage from "@/components/BeanImage";
import FreshnessBadge from "@/components/FreshnessBadge";
import { guideByMethod } from "@/data/guides";

// 제외 사유를 같은 이유끼리 묶는다(많은 순)
function groupSkipped(skipped: [string, string][]): [string, string[]][] {
  const m = new Map<string, string[]>();
  for (const [n, why] of skipped) {
    const key = why.startsWith("재고") ? "재고 부족" : why.includes("맞지 않음") ? why.replace("에 맞지 않음", " 추출에 맞지 않음") : why;
    m.set(key, [...(m.get(key) ?? []), n]);
  }
  return [...m].sort((a, b) => b[1].length - a[1].length);
}

const START_AFTER_DAYS = 3; // 첫 배송 예정일 = 오늘 + 3일(예시, 운영 정책 확정 전)
const WD = ["일", "월", "화", "수", "목", "금", "토"];
const fmt = (d: Date) => `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WD[d.getUTCDay()]})`;

export default function Result({ beans, today }: { beans: Bean[]; today: string }) {
  const { profile: p, saved } = useProfile();
  const t = parseDate(today);
  const { recs, skipped } = recommend(p, beans, t);
  const dates = schedule(p, new Date(t.getTime() + START_AFTER_DAYS * 86400000));

  return (
    <main>
      <header className="topbar"><Link href="/taste">‹ 다시 진단하기</Link></header>
      <section className="section" style={{ marginTop: 0 }}>
        <h1 className="h1">산미와 바디 취향에 가까운 원두를 골랐어요</h1>
        <p className="caption" style={{ marginTop: 6 }}>
          내 취향: 산미 {p.acidity} · 바디 {p.body} · 쓴맛 {p.bitter} · {p.method} · {p.cycle}마다 {p.grams}g
          {p.decaf_only ? " · 디카페인만" : p.allow_decaf ? " · 디카페인 포함" : ""}
          {!saved && " (기본값 — 진단을 하면 바뀌어요)"}
        </p>
      </section>

      <section className="section">
        {recs.length === 0 ? (
          <div className="card empty">
            <p className="h2">지금 조건에 맞는 원두가 없어요</p>
            <p className="caption">아래 제외 사유를 보고 추출 방식이나 용량을 바꿔 보세요.</p>
            <Link className="btn btn-ghost" href="/taste">조건 바꾸기</Link>
          </div>
        ) : (
          <ol className="rec-list">
            {recs.map((r, i) => (
              <li key={r.name} className="card rec-card">
                <BeanImage file={beanImg(r.bean.id)} label={r.bean.origin ?? r.name} className="rec-img" />
                <div>
                  <p className="caption">추천 {i + 1}</p>
                  <p className="h2">{r.name}</p>
                  <p className="caption">{r.bean.notes?.join(" · ")}</p>
                  <div style={{ margin: "6px 0" }}><FreshnessBadge label={r.fresh} /></div>
                  <p className="caption">추천 이유</p>
                  <ul className="reasons">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
                  <p style={{ fontWeight: 700, marginTop: 6 }}>1회 {r.price.toLocaleString()}원 <span className="caption">({p.grams}g)</span></p>
                  <Link className="btn btn-primary" style={{ marginTop: 10 }} href={`/beans/${r.bean.id}`}>이 원두 자세히 보기</Link>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {skipped.length > 0 && (
        <section className="section">
          <h2 className="h2" style={{ marginBottom: 4 }}>추천에서 뺀 원두 {skipped.length}종</h2>
          <p className="caption" style={{ marginBottom: 12 }}>이유별로 묶었어요. 눌러서 원두 이름을 볼 수 있어요.</p>
          <div className="card">
            {groupSkipped(skipped).map(([why, names]) => (
              <details key={why} className="group">
                <summary><span><strong>{why}</strong> <span className="caption">· {names.length}종</span></span></summary>
                <p>{names.join(", ")}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>배송 예정일 미리보기</h2>
        <div className="card">
          <ol className="dates">{dates.map((d, i) => <li key={iso(d)}><span className="caption">{i + 1}회차</span> {fmt(d)}</li>)}</ol>
          <p className="caption" style={{ marginTop: 8 }}>주말이면 다음 월요일로 미뤄요. 공휴일은 아직 반영하지 않았어요. 첫 배송일(오늘+{START_AFTER_DAYS}일)은 예시예요.</p>
          <p className="caption" style={{ marginTop: 4 }}>{grindNote(p.method)} <Link href={`/guide/${guideByMethod(p.method)?.slug ?? ""}`} style={{ textDecoration: "underline" }}>{p.method} 레시피 보기</Link></p>
        </div>
      </section>

      <p className="notice">{DISCLAIMER}</p>
    </main>
  );
}
