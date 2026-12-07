"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Bean, CYCLES, METHODS, STALE, age, freshness, parseDate } from "@/lib/engine";
import { useProfile } from "@/lib/profile";
import { CHANGE_DEADLINE_DAYS, RatingLite, Sub, SubType, TIERS, GIFT_AT, GIFT_NAME, TYPES, beansFor, pricing, weekday } from "@/lib/subscription";
import { COLLECTIONS, collectionById } from "@/data/collections";
import { GRAMS_PER_CUP, suggestPlan } from "@/lib/consumption";
import { schedule } from "@/lib/engine";
import { fmtDate, won } from "@/lib/format";
import type { Address } from "@/lib/store";
import { createSubscription } from "@/app/actions";
import AddressFields, { EMPTY_ADDRESS } from "@/components/AddressFields";
import BeanImage from "@/components/BeanImage";
import PayWindow from "@/components/PayWindow";
import { beanImg } from "@/data/images";

const GRAMS = [200, 400, 600, 1000];
const TYPE_DESC: Record<SubType, string> = {
  fixed: "고른 원두 한 가지를 계속 받아요",
  curated: "회차마다 내 취향에 맞는 원두로 바꿔 보내요",
  bundle: "한 번에 원두 2~3종을 함께 받아요",
};

export default function Builder({ beans, today, first, hasAddress, payLabel, initialType, initialCollection, ratings }: { beans: Bean[]; today: string; first: string; hasAddress: boolean; payLabel: string | null; initialType: SubType; initialCollection: string | null; ratings: RatingLite[] }) {
  const t = parseDate(today);
  const { profile } = useProfile();
  const [type, setType] = useState<SubType>(initialType);
  const [collection, setCollection] = useState<string | null>(initialCollection);
  const [cups, setCups] = useState(1);
  const [people, setPeople] = useState(1);
  const [ids, setIds] = useState<string[]>([]);
  const [grams, setGrams] = useState(200);
  const [grind, setGrind] = useState("홀빈");
  const [cycle, setCycle] = useState("2주");
  const [date, setDate] = useState(first);
  const [addr, setAddr] = useState<Address>(EMPTY_ADDRESS);
  const [consent, setConsent] = useState(false);
  const [payName, setPayName] = useState(payLabel);
  const [payOpen, setPayOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    try {
      const pick = JSON.parse(localStorage.getItem("beanly.pick") ?? "null");
      if (pick?.beanId) { setIds([pick.beanId]); setGrams(pick.grams ?? 200); setGrind(pick.grind ?? "홀빈"); }
    } catch {}
    setCycle(profile.cycle in CYCLES ? profile.cycle : "2주");
  }, [profile.cycle]);

  const why = (b: Bean) => { const d = age(b, t); return d < 0 || d > STALE ? freshness(d) : b.stock_g < grams ? `재고 ${b.stock_g}g 부족` : null; };
  const toggle = (id: string) => {
    if (type === "fixed") return setIds([id]);
    setIds((x) => (x.includes(id) ? x.filter((y) => y !== id) : x.length >= 3 ? x : [...x, id]));
  };
  const changeType = (k: SubType) => { setType(k); setIds((x) => (k === "fixed" ? x.slice(0, 1) : k === "curated" ? [] : x)); };

  const draft: Sub = { type, bean_ids: ids, grams, grind, cycle, next_date: weekday(date || first), status: "active", pause_until: null, collection };
  const col = collectionById(collection);
  const picked = useMemo(() => beansFor(draft, beans, profile, today, ratings, col?.match), [type, ids.join(), grams, cycle, profile, beans, today, collection]); // eslint-disable-line react-hooks/exhaustive-deps
  const plan = suggestPlan(cups, profile.method in GRAMS_PER_CUP ? profile.method : "핸드드립", people);
  const price = pricing(picked, grams);
  const dates = schedule({ cycle }, draft.next_date).map((d) => d.toISOString().slice(0, 10));
  const needCount = type === "fixed" ? ids.length === 1 : type === "bundle" ? ids.length >= 2 : picked.length === 1;

  const submit = () => start(async () => {
    setMsg("");
    const r = await createSubscription({ type, bean_ids: ids, grams, grind, cycle, next_date: date, collection }, hasAddress ? null : addr, consent);
    if (r && !r.ok) setMsg(r.msg);
  });

  return (
    <div className="builder">
      <section className="section">
        <h2 className="h2">1. 구독 방식</h2>
        <div className="type-list" role="radiogroup">
          {(Object.keys(TYPES) as SubType[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={type === k} className="type-opt" onClick={() => changeType(k)}>
              <strong>{TYPES[k]}</strong><span className="caption">{TYPE_DESC[k]}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="h2">2. 원두 {type === "bundle" && <span className="caption">({ids.length}/3, 2종 이상)</span>}</h2>
        {type === "curated" ? (
          <div className="card">
            <p className="caption" style={{ marginBottom: 6 }}>스타일을 고르면 그 안에서 골라 드려요</p>
            <div className="chips" style={{ marginTop: 0, marginBottom: 10 }}>
              <button type="button" className="chip-btn" aria-pressed={!collection} onClick={() => setCollection(null)}>내 취향대로</button>
              {COLLECTIONS.map((c) => <button key={c.id} type="button" className="chip-btn" aria-pressed={collection === c.id} onClick={() => setCollection(c.id)}>{c.title}</button>)}
            </div>
            <p>다음 회차 예상 원두: <strong>{picked[0]?.name ?? "지금 조건에 맞는 원두가 없어요"}</strong></p>
            <p className="caption">저장된 취향(산미 {profile.acidity}·바디 {profile.body}·쓴맛 {profile.bitter}, {profile.method}){ratings.some((r) => r.score >= 4) && "과 높게 평가한 원두"}를 기준으로, 회차마다 바뀔 수 있어요.{ratings.some((r) => r.score <= 2) && " 2점 이하로 평가한 원두는 빼요."}</p>
          </div>
        ) : (
          <ul className="pick-list">
            {beans.map((b) => {
              const off = why(b);
              const on = ids.includes(b.id!);
              return (
                <li key={b.id}>
                  <button type="button" className="pick-opt" aria-pressed={on} disabled={!!off} onClick={() => toggle(b.id!)}>
                    <BeanImage file={beanImg(b.id)} label={b.name} className="pick-img" />
                    <span className="pick-text">
                      <strong>{b.name}</strong>
                      <span className="caption">{off ? `선택 불가: ${off}` : b.notes?.join(" · ")}</span>
                      <span className="caption pick-price">{won(b.price_per_200g)} / 200g</span>
                    </span>
                    <span className="pick-state">{off ? "불가" : on ? "✓ 선택됨" : "선택"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="section">
        <h2 className="h2">3. 배송 구성</h2>
        <div className="card calc" style={{ marginBottom: 12 }}>
          <p className="h2">얼마나 받으면 될까요?</p>
          <div className="calc-row">하루 <input className="input" type="number" min={1} max={10} value={cups} onChange={(e) => setCups(Math.max(1, Number(e.target.value) || 1))} aria-label="하루 잔 수" />잔 ×
            <input className="input" type="number" min={1} max={6} value={people} onChange={(e) => setPeople(Math.max(1, Number(e.target.value) || 1))} aria-label="마시는 사람 수" />명</div>
          {plan && <>
            <p>1주에 약 <strong>{plan.weeklyUse}g</strong> 마셔요 → <strong>{plan.cycleWeeks}주마다 {plan.grams}g</strong> 추천</p>
            <p className="caption">{plan.note} 원두는 개봉 후 2~3주 안에 마시는 게 가장 맛있어요.</p>
            <button type="button" className="btn btn-ghost" onClick={() => { setGrams(plan.grams); setCycle(`${plan.cycleWeeks}주`); }}>이대로 적용</button>
          </>}
        </div>
        <div className="card form-rows">
          <label>용량{type === "bundle" ? " (원두 1종당)" : ""}<select value={grams} onChange={(e) => setGrams(Number(e.target.value))}>{GRAMS.map((g) => <option key={g} value={g}>{g}g</option>)}</select></label>
          <label>분쇄<select value={grind} onChange={(e) => setGrind(e.target.value)}><option value="홀빈">홀빈(원두 그대로)</option>{Object.keys(METHODS).map((m) => <option key={m} value={m}>{m}용 · {METHODS[m]}</option>)}</select></label>
          <div><span style={{ fontWeight: 600, fontSize: 14 }}>배송 주기</span>
            <div className="chips" style={{ marginTop: 6 }}>{Object.keys(CYCLES).map((c) => <button key={c} type="button" className="chip-btn" aria-pressed={cycle === c} onClick={() => setCycle(c)}>{c}마다</button>)}</div>
          </div>
          <label>첫 배송일<input className="input" type="date" min={first} value={date} onChange={(e) => setDate(e.target.value)} /></label>
          {date && date !== draft.next_date && <p className="caption">주말이라 {fmtDate(draft.next_date)}로 미뤄요.</p>}
        </div>
      </section>

      {!hasAddress && (
        <section className="section">
          <h2 className="h2">4. 배송지</h2>
          <div className="card"><AddressFields value={addr} onChange={setAddr} consent={consent} onConsent={setConsent} /></div>
        </section>
      )}

      <section className="section">
        <h2 className="h2">{hasAddress ? 4 : 5}. 결제 수단</h2>
        <div className="card">
          {payName
            ? <div className="section-head"><span><strong>{payName}</strong><br /><span className="caption">회차마다 이 카드로 결제돼요(테스트 모드)</span></span><button type="button" className="btn btn-ghost" onClick={() => setPayOpen(true)}>변경</button></div>
            : <><p className="test-badge">테스트 모드 · 실제로 결제되지 않아요</p><button type="button" className="btn btn-primary btn-block" style={{ marginTop: 10 }} onClick={() => setPayOpen(true)}>카드 등록(결제창 열기)</button></>}
          {payOpen && <PayWindow onClose={() => setPayOpen(false)} onDone={(l) => { setPayName(l); setPayOpen(false); }} />}
          <p className="caption" style={{ marginTop: 8 }}>회차 결제는 발송 준비 때(배송 2일 전쯤) 이뤄지고, 결제가 끝나면 송장번호가 생겨요.</p>
        </div>
      </section>

      <section className="section">
        <div className="card summary">
          <h2 className="h2">구독 요약</h2>
          <p>{TYPES[type]} · {picked.map((b) => b.name).join(" + ") || (type === "curated" ? "지금 조건(용량·재고)에 맞는 원두 없음" : "원두 미선택")} · {grams}g{picked.length > 1 ? "씩" : ""} · {grind} · {cycle}마다</p>
          <dl>
            <div><dt>정가</dt><dd>{won(price.list)}</dd></div>
            <div><dt>구독 할인 {Math.round(price.rate * 100)}% (1회차)</dt><dd>-{won(price.discount)}</dd></div>
            <div className="total"><dt>1회 예상 금액</dt><dd>{won(price.total)}</dd></div>
          </dl>
          <p className="caption">배송 예정: {dates.map(fmtDate).join(" → ")}</p>
          <ul className="perks">
            <li>로스팅 후 3일 이내 발송</li>
            <li>오래 구독할수록 할인: {TIERS.map((t) => t.label).join(" · ")}</li>
            <li>{GIFT_AT.join("·")}회차에 {GIFT_NAME} 선물</li>
            <li>첫 원두 보장: 첫 원두가 안 맞으면 다음 회차를 무료로 교환</li>
            <li>배송 {CHANGE_DEADLINE_DAYS}일 전까지 건너뛰기·구성 변경 가능, 일시정지·해지는 언제든</li>
          </ul>
          <p className="caption">지금은 테스트 모드라 실제 결제·택배 발송은 일어나지 않아요.</p>
        </div>
        <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={!needCount || pending} onClick={submit}>
          {pending ? "저장 중…" : "구독 신청하기"}
        </button>
        {msg && <p role="alert" className="caption" style={{ color: "var(--rose-500)", marginTop: 8 }}>{msg}</p>}
      </section>
    </div>
  );
}
