"use client";
import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import type { Address } from "@/lib/store";

// 카카오 우편번호 서비스. 반드시 새 주소(t1.kakaocdn.net)로 불러온다 — 옛 주소(t1.daumcdn.net)는 종료 공지가 뜬다.
const POSTCODE_SRC = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
type PostcodeData = { zonecode: string; roadAddress: string; jibunAddress: string; buildingName: string; apartment: string };
declare global {
  interface Window { daum?: { Postcode: new (o: Record<string, unknown>) => { embed: (el: HTMLElement, o?: Record<string, unknown>) => void } } }
}

export const EMPTY_ADDRESS: Address = { name: "", phone: "", zipcode: "", addr1: "", addr2: "" };

function AddressSheet({ onPick, onClose }: { onPick: (d: PostcodeData) => void; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let tries = 0;
    const t = setInterval(() => {
      if (window.daum?.Postcode && box.current) {
        clearInterval(t);
        new window.daum.Postcode({
          oncomplete: onPick, width: "100%", height: "100%",
          theme: { bgColor: "#FCFAF6", searchBgColor: "#FCFAF6", pageBgColor: "#FCFAF6", textColor: "#2F211C", queryTextColor: "#2F211C", emphTextColor: "#684331", outlineColor: "#E8DED3" },
        }).embed(box.current, { autoClose: false });
      } else if (++tries > 50) { clearInterval(t); setFailed(true); }
    }, 100);
    return () => clearInterval(t);
  }, [onPick]);
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal addr-modal" role="dialog" aria-modal="true" aria-label="주소 검색" onClick={(e) => e.stopPropagation()}>
        <div className="section-head" style={{ marginBottom: 0 }}><p className="h2">주소 검색</p><button className="caption" onClick={onClose}>닫기 ✕</button></div>
        {failed ? <p className="caption" role="status">주소 검색을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p> : <div ref={box} className="addr-embed" />}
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
      <Script src={POSTCODE_SRC} strategy="lazyOnload" />
      <label>받는 분<input className="input" value={value.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" maxLength={30} /></label>
      <label>휴대폰 번호<input className="input" value={value.phone} onChange={(e) => set("phone", e.target.value.replace(/[^\d-]/g, ""))} inputMode="tel" placeholder="010-0000-0000" autoComplete="tel" maxLength={13} /></label>
      <div className="addr-field">
        <span>주소</span>
        <button type="button" className="addr-pick" onClick={() => setOpen(true)}>
          {value.addr1 ? <><span className="chip">{value.zipcode}</span> {value.addr1}</> : <span className="caption">🔍 주소 검색 (동 이름만 입력해도 돼요)</span>}
        </button>
        <input className="input" value={value.addr2} onChange={(e) => set("addr2", e.target.value)} placeholder="상세 주소 (동·호수)" aria-label="상세 주소" maxLength={100} />
      </div>
      {onConsent && (
        <label className="consent">
          <input type="checkbox" checked={!!consent} onChange={(e) => onConsent(e.target.checked)} />
          <span>[필수] 배송을 위한 개인정보(이름·휴대폰 번호·주소) 수집·이용에 동의합니다. 회원 탈퇴 시 삭제돼요. <Link href="/privacy" target="_blank">자세히</Link></span>
        </label>
      )}
      {open && <AddressSheet onClose={() => setOpen(false)} onPick={(d) => {
        const extra = d.buildingName && d.apartment === "Y" ? ` (${d.buildingName})` : "";
        onChange({ ...value, zipcode: d.zonecode, addr1: (d.roadAddress || d.jibunAddress) + extra });
        setOpen(false);
      }} />}
    </div>
  );
}
