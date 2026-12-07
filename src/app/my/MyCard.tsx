"use client";
import { useState, useTransition } from "react";
import { deleteCard, saveCard } from "@/app/actions";
import CardFields, { EMPTY_CARD } from "@/components/CardFields";

/** 마이: 결제 수단(테스트 카드) 등록·변경·삭제 */
export default function MyCard({ label }: { label: string | null }) {
  const [edit, setEdit] = useState(!label);
  const [card, setCard] = useState(EMPTY_CARD);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const run = (f: () => Promise<{ ok: boolean; msg: string }>) => start(async () => { const r = await f(); setMsg(r.msg); if (r.ok) { setEdit(false); setCard(EMPTY_CARD); } });
  return (
    <div className="card">
      {label && !edit && (
        <div className="section-head"><strong>{label}</strong>
          <span style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setEdit(true)}>변경</button>
            <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => run(deleteCard)}>삭제</button>
          </span>
        </div>
      )}
      {edit && (
        <>
          <CardFields value={card} onChange={setCard} />
          <button type="button" className="btn btn-primary btn-block" style={{ marginTop: 12 }} disabled={pending} onClick={() => run(() => saveCard(card))}>{label ? "이 카드로 바꾸기" : "테스트 카드 등록"}</button>
          {label && <button type="button" className="btn btn-ghost btn-block" style={{ marginTop: 8 }} onClick={() => setEdit(false)}>취소</button>}
        </>
      )}
      {msg && <p className="caption" role="status" style={{ marginTop: 8 }}>{msg}</p>}
    </div>
  );
}
