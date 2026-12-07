"use client";
import { useEffect, useState, useTransition } from "react";
import { Bean, CYCLES, METHODS, schedule } from "@/lib/engine";
import { CHANGE_DEADLINE_DAYS, PAUSE_WEEKS, Sub, TIERS, TYPES, nextRound } from "@/lib/subscription";
import { STATUS_LABEL, fmtDate, won } from "@/lib/format";
import type { SubEvent } from "@/lib/store";
import { updateSubscription } from "@/app/actions";

const EV: Record<string, string> = { guarantee: "첫 원두 보장(다음 회차 무료 교환)", create: "구독 신청", skip: "건너뛰기", pause: "일시정지", resume: "재개", cancel: "해지", change: "구성 변경", auto: "자동 정리(배송일 지남·일시정지 종료)" };
type Dialog = null | "skip" | "pause" | "cancel" | "change" | "guarantee";

export default function Manage({ sub, beans, picked, price, canChange, first, history, created, collectionTitle, canGuarantee }: {
  sub: Sub; beans: Bean[]; picked: string[]; price: { list: number; discount: number; total: number; rate: number; gift: string | null };
  collectionTitle: string | null; canGuarantee: boolean;
  canChange: boolean; first: string; history: SubEvent[]; created: boolean;
}) {
  const [dlg, setDlg] = useState<Dialog>(null);
  const [toast, setToast] = useState(created ? "구독 신청이 저장됐어요" : "");
  const [err, setErr] = useState("");
  const [weeks, setWeeks] = useState<number | null>(4);
  const [form, setForm] = useState({ bean_ids: sub.bean_ids, grams: sub.grams, grind: sub.grind, cycle: sub.cycle, next_date: sub.next_date });
  const [pending, start] = useTransition();
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(""), 3000); return () => clearTimeout(t); } }, [toast]);

  const run = (op: Parameters<typeof updateSubscription>[1]) => start(async () => {
    setErr("");
    const r = await updateSubscription(sub.id!, op);
    if (r.ok) { setDlg(null); setToast(r.msg); } else setErr(r.msg);
  });
  const dates = sub.status === "active" ? schedule({ cycle: sub.cycle }, sub.next_date).map((d) => d.toISOString().slice(0, 10)) : [];
  const locked = !canChange;

  return (
    <>
      <section className="section" style={{ marginTop: 0 }}>
        <span className="caption">{TYPES[sub.type]}{collectionTitle && ` · ${collectionTitle}`} · <b className={`st st-${sub.status}`}>{STATUS_LABEL[sub.status]}</b></span>
        <h1 className="h1">{picked.join(" + ") || "지금 조건에 맞는 원두가 없어요"}</h1>
        {sub.type === "curated" && <p className="caption">추천형: 회차마다 취향에 맞춰 바뀌어요. 위는 다음 회차 예상 원두예요.</p>}
        <p className="caption" style={{ marginTop: 4 }}>{sub.grams}g{picked.length > 1 ? "씩" : ""} · {sub.grind} · {sub.cycle}마다</p>
        <p style={{ marginTop: 4 }}>다음 {nextRound(sub)}회차 <strong>{won(price.total)}</strong> <span className="caption">({sub.next_free ? "첫 원두 보장으로 무료" : `구독 할인 ${Math.round(price.rate * 100)}%`}, 정가 {won(price.list)})</span></p>
        {price.gift && <p className="caption" style={{ color: "var(--sage-500)" }}>{nextRound(sub)}회차 선물: {price.gift}</p>}
        <div className="tier-table" style={{ marginTop: 8 }}>{TIERS.map((t, i) => { const nr = nextRound(sub); const on = nr >= t.from && (i === TIERS.length - 1 || nr < TIERS[i + 1].from); return <div key={t.from} className={on ? "on" : ""}>{t.label}</div>; })}</div>
      </section>

      <section className="section">
        <div className="card next-card">
          {sub.status === "active" && <>
            <p className="caption">다음 배송</p>
            <p className="h1">{fmtDate(sub.next_date)}</p>
            <p className="caption">{locked ? `배송 ${CHANGE_DEADLINE_DAYS}일 전이 지나 이번 회차는 건너뛰기·변경이 마감됐어요. 일시정지·해지는 할 수 있어요.` : `${fmtDate(sub.next_date)} 기준 ${CHANGE_DEADLINE_DAYS}일 전까지 건너뛰기·구성 변경을 할 수 있어요.`}</p>
            <p className="caption" style={{ marginTop: 6 }}>이후 예정: {dates.slice(1).map(fmtDate).join(" → ")}</p>
          </>}
          {sub.status === "paused" && <><p className="h2">일시정지 중</p><p className="caption">{sub.pause_until ? `${fmtDate(sub.pause_until)}부터 자동으로 다시 배송돼요.` : "직접 재개할 때까지 배송하지 않아요."}</p></>}
          {sub.status === "canceled" && <p className="h2">해지된 구독이에요</p>}
        </div>
      </section>

      {sub.status !== "canceled" && (
        <section className="section">
          <div className="action-grid">
            {sub.status === "active" && <>
              <button className="btn btn-ghost" disabled={locked} onClick={() => setDlg("skip")}>다음 배송 건너뛰기</button>
              <button className="btn btn-ghost" disabled={locked} onClick={() => setDlg("change")}>구성 변경</button>
              <button className="btn btn-ghost" onClick={() => setDlg("pause")}>일시정지</button>
            </>}
            {sub.status === "paused" && <button className="btn btn-primary" disabled={pending} onClick={() => run({ kind: "resume" })}>지금 다시 시작</button>}
            {canGuarantee && <button className="btn btn-primary" onClick={() => setDlg("guarantee")}>첫 원두가 안 맞아요</button>}
            <button className="btn btn-ghost danger" onClick={() => setDlg("cancel")}>구독 해지</button>
          </div>
        </section>
      )}

      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>변경 이력</h2>
        <ul className="card history">
          {history.map((h, i) => (
            <li key={i}><span>{EV[h.event_type] ?? h.event_type}</span><span className="caption">{new Date(h.created_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "short", timeStyle: "short" })}</span></li>
          ))}
        </ul>
      </section>
      <p className="notice">테스트 모드: 결제·송장 기록은 남지만 실제 결제와 택배 발송은 일어나지 않아요.</p>

      {dlg && (
        <div className="modal-back" onClick={() => setDlg(null)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            {dlg === "skip" && <>
              <p className="h2">다음 배송을 한 번 건너뛸까요?</p>
              <p className="caption">구독은 계속 유지돼요. {fmtDate(sub.next_date)} 배송을 건너뛰고 다음 회차로 넘어가요.</p>
              <button className="btn btn-primary btn-block" disabled={pending} onClick={() => run({ kind: "skip" })}>건너뛰기</button>
            </>}
            {dlg === "pause" && <>
              <p className="h2">얼마나 쉬어 갈까요?</p>
              <div className="chips">
                {PAUSE_WEEKS.map((w) => <button key={w} className="chip-btn" aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{w}주</button>)}
                <button className="chip-btn" aria-pressed={weeks === null} onClick={() => setWeeks(null)}>재개할 때까지</button>
              </div>
              <p className="caption">{weeks ? `${weeks}주 뒤 자동으로 다시 배송돼요.` : "‘지금 다시 시작’을 누를 때까지 배송하지 않아요."}</p>
              <button className="btn btn-primary btn-block" disabled={pending} onClick={() => run({ kind: "pause", weeks })}>일시정지</button>
            </>}
            {dlg === "guarantee" && <>
              <p className="h2">첫 원두 보장</p>
              <p className="caption">첫 원두가 입맛에 맞지 않았다면 다음 회차를 무료로 바꿔 드려요. 구독마다 한 번 쓸 수 있어요.</p>
              {sub.type !== "curated" ? <span className="chips" style={{ marginTop: 0 }}>{beans.map((b) => {
                const on = form.bean_ids.includes(b.id!);
                return <button key={b.id} type="button" className="chip-btn" aria-pressed={on} onClick={() => setForm((f) => ({ ...f, bean_ids: sub.type === "fixed" ? [b.id!] : on ? f.bean_ids.filter((x) => x !== b.id) : [...f.bean_ids, b.id!].slice(0, 3) }))}>{b.name}</button>;
              })}</span> : <p className="caption">추천형은 다음 회차에 다른 원두로 골라 드려요. 원두를 평가해 두면 더 잘 맞춰 드려요.</p>}
              <button className="btn btn-primary btn-block" disabled={pending} onClick={() => run({ kind: "guarantee", bean_ids: form.bean_ids })}>다음 회차 무료로 바꾸기</button>
            </>}
            {dlg === "cancel" && <>
              <p className="h2">구독을 해지할까요?</p>
              <p className="caption">해지하면 다시 되돌릴 수 없고, 새로 구독을 만들어야 해요. 잠시 쉬고 싶다면 일시정지도 있어요.</p>
              <button className="btn btn-primary btn-block danger-fill" disabled={pending} onClick={() => run({ kind: "cancel" })}>해지하기</button>
            </>}
            {dlg === "change" && <div className="form-rows">
              <p className="h2">구성 변경</p>
              {sub.type !== "curated" && <label>원두 {sub.type === "bundle" && "(2~3종)"}
                <span className="chips" style={{ marginTop: 0 }}>{beans.map((b) => {
                  const on = form.bean_ids.includes(b.id!);
                  return <button key={b.id} type="button" className="chip-btn" aria-pressed={on} onClick={() => setForm((f) => ({ ...f, bean_ids: sub.type === "fixed" ? [b.id!] : on ? f.bean_ids.filter((x) => x !== b.id) : [...f.bean_ids, b.id!].slice(0, 3) }))}>{b.name}</button>;
                })}</span>
              </label>}
              <label>용량<select value={form.grams} onChange={(e) => setForm({ ...form, grams: Number(e.target.value) })}>{[200, 400, 600, 1000].map((g) => <option key={g} value={g}>{g}g</option>)}</select></label>
              <label>분쇄<select value={form.grind} onChange={(e) => setForm({ ...form, grind: e.target.value })}><option value="홀빈">홀빈</option>{Object.keys(METHODS).map((m) => <option key={m} value={m}>{m}용</option>)}</select></label>
              <label>배송 주기<select value={form.cycle} onChange={(e) => setForm({ ...form, cycle: e.target.value })}>{Object.keys(CYCLES).map((c) => <option key={c} value={c}>{c}마다</option>)}</select></label>
              <label>다음 배송일<input className="input" type="date" min={first} value={form.next_date} onChange={(e) => setForm({ ...form, next_date: e.target.value })} /></label>
              <button className="btn btn-primary btn-block" disabled={pending} onClick={() => run({ kind: "change", patch: { ...form, ...(form.next_date === sub.next_date ? { next_date: undefined } : {}) } })}>변경 저장</button>
            </div>}
            <button className="btn btn-block" onClick={() => setDlg(null)}>닫기</button>
            {err && <p role="alert" className="caption" style={{ color: "var(--rose-500)" }}>{err}</p>}
          </div>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
