"use client";
import Link from "next/link";
import { useState } from "react";
import type { Address } from "@/lib/store";
import type { JusoItem, JusoResult } from "@/lib/juso";

export const EMPTY_ADDRESS: Address = { name: "", phone: "", zipcode: "", addr1: "", addr2: "" };

function AddressSearch({ onPick, onClose }: { onPick: (j: JusoItem) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<JusoItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (p: number) => {
    setBusy(true); setMsg("");
    try {
      const r: JusoResult = await (await fetch(`/api/address?q=${encodeURIComponent(q)}&page=${p}`)).json();
      if (!r.ok) { setMsg(r.msg ?? "주소 검색에 실패했어요"); if (p === 1) setItems([]); return; }
      setItems((x) => (p === 1 ? r.items : [...x, ...r.items])); setTotal(r.total); setPage(p);
      if (r.total === 0) setMsg("검색 결과가 없어요. 도로명+건물번호(예: 테헤란로 152)로 찾아보세요.");
    } catch { setMsg("주소 검색 서버에 연결하지 못했어요"); } finally { setBusy(false); }
  };

  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal addr-modal" role="dialog" aria-modal="true" aria-label="주소 검색" onClick={(e) => e.stopPropagation()}>
        <div className="section-head" style={{ marginBottom: 0 }}><p className="h2">주소 검색</p><button className="caption" onClick={onClose}>닫기 ✕</button></div>
        <form className="addr-search" onSubmit={(e) => { e.preventDefault(); run(1); }}>
          <input className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="도로명, 건물명, 동/번지" enterKeyHint="search" />
          <button className="btn btn-primary" disabled={busy || q.trim().length < 2}>{busy ? "…" : "검색"}</button>
        </form>
        {items.length === 0 && !msg && <p className="caption">예) 테헤란로 152 · 역삼동 737 · 강남파이낸스센터</p>}
        {msg && <p className="caption" role="status">{msg}</p>}
        <ul className="addr-list">
          {items.map((j, i) => (
            <li key={i}><button type="button" onClick={() => onPick(j)}>
              <span className="chip">{j.zipcode}</span>
              <strong>{j.road}{j.building && ` (${j.building})`}</strong>
              <span className="caption">지번 {j.jibun}</span>
            </button></li>
          ))}
        </ul>
        {items.length < total && <button className="btn btn-ghost btn-block" disabled={busy} onClick={() => run(page + 1)}>더 보기 ({items.length}/{total})</button>}
      </div>
    </div>
  );
}

export default function AddressFields({ value, onChange, consent, onConsent }: {
  value: Address; onChange: (a: Address) => void; consent?: boolean; onConsent?: (v: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const set = (k: keyof Address, v: string) => onChange({ ...value, [k]: v });
  return (
    <div className="form-rows">
      <label>받는 분<input className="input" value={value.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" maxLength={30} /></label>
      <label>휴대폰 번호<input className="input" value={value.phone} onChange={(e) => set("phone", e.target.value.replace(/[^\d-]/g, ""))} inputMode="tel" placeholder="010-0000-0000" autoComplete="tel" maxLength={13} /></label>
      <div className="addr-field">
        <span>주소</span>
        <button type="button" className="addr-pick" onClick={() => setOpen(true)}>
          {value.addr1 ? <><span className="chip">{value.zipcode}</span> {value.addr1}</> : <span className="caption">🔍 주소 검색</span>}
        </button>
        <input className="input" value={value.addr2} onChange={(e) => set("addr2", e.target.value)} placeholder="상세 주소 (동·호수)" aria-label="상세 주소" maxLength={100} />
      </div>
      {onConsent && (
        <label className="consent">
          <input type="checkbox" checked={!!consent} onChange={(e) => onConsent(e.target.checked)} />
          <span>[필수] 배송을 위한 개인정보(이름·휴대폰 번호·주소) 수집·이용에 동의합니다. 회원 탈퇴 시 삭제돼요. <Link href="/privacy" target="_blank">자세히</Link></span>
        </label>
      )}
      {open && <AddressSearch onClose={() => setOpen(false)} onPick={(j) => { onChange({ ...value, zipcode: j.zipcode, addr1: j.road + (j.building ? ` (${j.building})` : "") }); setOpen(false); }} />}
    </div>
  );
}
