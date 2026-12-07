"use client";
import { useState, useTransition } from "react";
import { deleteCard } from "@/app/actions";
import PayWindow from "@/components/PayWindow";

/** 마이: 결제 수단 등록·변경(테스트 결제창)·삭제 */
export default function MyCard({ label }: { label: string | null }) {
  const [name, setName] = useState(label);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="card">
      {name ? (
        <div className="section-head"><strong>{name}</strong>
          <span style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>변경</button>
            <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => start(async () => { const r = await deleteCard(); setMsg(r.msg); if (r.ok) setName(null); })}>삭제</button>
          </span>
        </div>
      ) : (
        <><p className="caption">등록된 결제 수단이 없어요.</p><button type="button" className="btn btn-primary btn-block" style={{ marginTop: 10 }} onClick={() => setOpen(true)}>카드 등록(결제창 열기)</button></>
      )}
      {open && <PayWindow onClose={() => setOpen(false)} onDone={(l) => { setName(l); setOpen(false); setMsg("결제 수단을 등록했어요"); }} />}
      {msg && <p className="caption" role="status" style={{ marginTop: 8 }}>{msg}</p>}
    </div>
  );
}
