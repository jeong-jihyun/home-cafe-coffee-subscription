"use client";
import { useState, useTransition } from "react";
import { processRoundAction, refundRoundAction } from "@/app/actions";
import { CARRIERS, DEFAULT_CARRIER } from "@/lib/shipping";

export default function RoundRow({ id, round, pay, tracking }: { id: number; round: number; pay: string | null; tracking: string | null }) {
  const [carrier, setCarrier] = useState(DEFAULT_CARRIER);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const run = (f: () => Promise<{ ok: boolean; msg: string }>) => start(async () => setMsg((await f()).msg));
  const state = tracking ? `발송됨 · ${tracking}` : pay === "paid" ? "결제 완료 · 송장 대기" : pay === "failed" ? "결제 실패" : pay === "refunded" ? "환불됨" : "처리 전";
  return (
    <div style={{ marginTop: 8 }}>
      <p className="caption">상태: <strong>{state}</strong></p>
      {!tracking && pay !== "refunded" && (
        <div className="round-actions">
          <select className="input" value={carrier} onChange={(e) => setCarrier(e.target.value)} aria-label="택배사">
            {Object.entries(CARRIERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button type="button" className="btn btn-primary" disabled={pending} onClick={() => run(() => processRoundAction(id, carrier))}>{pay === "failed" ? "다시 결제·송장 발급" : "결제·송장 발급"}</button>
          {pay === "paid" && <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => run(() => refundRoundAction(id, round))}>환불</button>}
        </div>
      )}
      {msg && <p className="caption" role="status" style={{ marginTop: 6 }}>{msg}</p>}
    </div>
  );
}
