"use client";
import type { CardInput } from "@/lib/payment";

export const EMPTY_CARD: CardInput = { number: "", expiry: "" };

/** 테스트 카드 입력칸. 실제 결제는 일어나지 않으며 카드번호는 끝 4자리만 남긴다. */
export default function CardFields({ value, onChange }: { value: CardInput; onChange: (c: CardInput) => void }) {
  const fmtNo = (s: string) => s.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
  const fmtExp = (s: string) => { const d = s.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };
  return (
    <div className="form-rows">
      <p className="test-badge">테스트 모드 · 실제로 결제되지 않아요</p>
      <label>카드번호<input className="input" inputMode="numeric" autoComplete="off" placeholder="4242 4242 4242 4242" value={value.number} onChange={(e) => onChange({ ...value, number: fmtNo(e.target.value) })} /></label>
      <label>유효기간<input className="input" inputMode="numeric" autoComplete="off" placeholder="MM/YY" value={value.expiry} onChange={(e) => onChange({ ...value, expiry: fmtExp(e.target.value) })} /></label>
      <p className="caption">실제 카드번호는 넣지 마세요. 아무 16자리면 되고, 끝자리가 0000이면 결제 실패를 연습할 수 있어요.</p>
    </div>
  );
}
