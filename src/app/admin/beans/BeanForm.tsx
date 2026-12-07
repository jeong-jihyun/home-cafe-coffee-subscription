"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { METHODS } from "@/lib/engine";
import type { AdminBean } from "@/lib/beans";
import { saveBeanAction } from "@/app/actions";

export default function BeanForm({ initial, isNew }: { initial: AdminBean; isNew: boolean }) {
  const router = useRouter();
  const [b, setB] = useState(initial);
  const [notes, setNotes] = useState((initial.notes ?? []).join(", "));
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof AdminBean>(k: K, v: AdminBean[K]) => setB((x) => ({ ...x, [k]: v }));
  const num = (v: string) => (v === "" ? NaN : Number(v));
  const text = (k: keyof AdminBean, label: string, ph = "") => (
    <label>{label}<input className="input" value={(b[k] as string) ?? ""} placeholder={ph} onChange={(e) => set(k, e.target.value as never)} /></label>
  );
  const save = () => start(async () => {
    const r = await saveBeanAction({ ...b, notes: notes.split(",") }, isNew);
    setMsg(r.msg);
    if (r.ok) { router.push("/admin"); router.refresh(); }
  });

  return (
    <div className="card form-rows">
      {isNew ? text("id", "주소용 ID (영문)", "예) honduras-marcala") : <p className="caption">ID: {b.id}</p>}
      {text("name", "원두 이름", "예) 온두라스 마르칼라")}
      <div className="grid2">{text("origin", "원산지")}{text("region", "지역")}</div>
      <div className="grid2">{text("process", "가공 방식", "워시드")}{text("roaster", "로스터리")}</div>
      <label>향미 노트 (쉼표로 구분, 최대 5개)<input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="캐러멜, 견과, 오렌지" /></label>
      <label>소개<input className="input" value={b.desc ?? ""} maxLength={120} onChange={(e) => set("desc", e.target.value)} /></label>
      <div className="grid2">
        <label>로스팅일<input className="input" type="date" value={b.roasted} onChange={(e) => set("roasted", e.target.value)} /></label>
        <label>재고 (g)<input className="input" type="number" inputMode="numeric" min={0} step={100} value={Number.isNaN(b.stock_g) ? "" : b.stock_g} onChange={(e) => set("stock_g", num(e.target.value))} /></label>
      </div>
      <label>200g 가격 (원)<input className="input" type="number" inputMode="numeric" min={1000} step={500} value={Number.isNaN(b.price_per_200g) ? "" : b.price_per_200g} onChange={(e) => set("price_per_200g", num(e.target.value))} /></label>
      {(["acidity", "body", "bitter"] as const).map((k) => (
        <label key={k}>{{ acidity: "산미", body: "바디", bitter: "쓴맛" }[k]} {b[k]}
          <input type="range" min={1} max={5} value={b[k]} onChange={(e) => set(k, Number(e.target.value))} style={{ accentColor: "var(--roast-700)" }} />
        </label>
      ))}
      <div><span style={{ fontWeight: 600, fontSize: 14 }}>어울리는 추출 방식</span>
        <div className="check-row">{Object.keys(METHODS).map((m) => (
          <label key={m}><input type="checkbox" checked={b.methods.includes(m)} onChange={(e) => set("methods", e.target.checked ? [...b.methods, m] : b.methods.filter((x) => x !== m))} />{m}</label>
        ))}</div>
      </div>
      <div className="check-row">
        <label><input type="checkbox" checked={!!b.decaf} onChange={(e) => set("decaf", e.target.checked)} />디카페인</label>
        <label><input type="checkbox" checked={b.active} onChange={(e) => set("active", e.target.checked)} />고객에게 보이기</label>
      </div>
      <button className="btn btn-primary btn-block" disabled={pending} onClick={save}>{pending ? "저장 중…" : isNew ? "원두 등록" : "저장"}</button>
      {msg && <p className="caption" role="status">{msg}</p>}
      <p className="caption">사진은 원두 ID와 같은 이름(bean-ID.jpg)으로 넣으면 표시돼요. 없으면 갈색 카드로 보여요.</p>
    </div>
  );
}
