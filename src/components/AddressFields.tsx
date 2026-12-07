"use client";
import Link from "next/link";
import Script from "next/script";
import type { Address } from "@/lib/store";

declare global {
  interface Window { daum?: { Postcode: new (o: { oncomplete: (d: { zonecode: string; roadAddress: string; jibunAddress: string; buildingName: string }) => void }) => { open: () => void } } }
}
export const EMPTY_ADDRESS: Address = { name: "", phone: "", zipcode: "", addr1: "", addr2: "" };

export default function AddressFields({ value, onChange, consent, onConsent }: {
  value: Address; onChange: (a: Address) => void; consent?: boolean; onConsent?: (v: boolean) => void;
}) {
  const set = (k: keyof Address, v: string) => onChange({ ...value, [k]: v });
  const search = () => {
    if (!window.daum) return alert("주소 검색을 불러오는 중이에요. 잠시 후 다시 눌러 주세요.");
    new window.daum.Postcode({
      oncomplete: (d) => onChange({ ...value, zipcode: d.zonecode, addr1: (d.roadAddress || d.jibunAddress) + (d.buildingName ? ` (${d.buildingName})` : "") }),
    }).open();
  };
  return (
    <div className="form-rows">
      <Script src="https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js" strategy="lazyOnload" />
      <label>받는 분<input className="input" value={value.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" maxLength={30} /></label>
      <label>휴대폰 번호<input className="input" value={value.phone} onChange={(e) => set("phone", e.target.value.replace(/[^\d-]/g, ""))} inputMode="tel" placeholder="010-0000-0000" autoComplete="tel" maxLength={13} /></label>
      <label>주소
        <span style={{ display: "flex", gap: 8 }}>
          <input className="input" value={value.zipcode} readOnly placeholder="우편번호" style={{ maxWidth: 120 }} aria-label="우편번호" />
          <button type="button" className="btn btn-ghost" onClick={search}>주소 검색</button>
        </span>
        <input className="input" value={value.addr1} readOnly placeholder="주소 검색을 눌러 주세요" aria-label="기본 주소" />
        <input className="input" value={value.addr2} onChange={(e) => set("addr2", e.target.value)} placeholder="상세 주소 (동·호수)" aria-label="상세 주소" maxLength={100} />
      </label>
      {onConsent && (
        <label className="consent">
          <input type="checkbox" checked={!!consent} onChange={(e) => onConsent(e.target.checked)} />
          <span>[필수] 배송을 위한 개인정보(이름·휴대폰 번호·주소) 수집·이용에 동의합니다. 구독 해지 후 회원 탈퇴 시 삭제돼요. <Link href="/privacy" target="_blank">자세히</Link></span>
        </label>
      )}
    </div>
  );
}
