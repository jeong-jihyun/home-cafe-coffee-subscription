"use client";
import { useState } from "react";
import { saveCard } from "@/app/actions";

// PG 결제창(카드 자동결제 등록) 흉내. 실제 카드사·PG로 연결되지 않는다(테스트 모드).
// 생년월일·비밀번호 앞 2자리는 형식만 확인하고 서버로 보내지 않는다. 카드번호도 서버는 끝 4자리만 남긴다.

const COMPANIES = ["신한카드", "KB국민카드", "삼성카드", "현대카드", "롯데카드", "하나카드", "우리카드", "BC카드", "NH농협카드"];

type Step = "company" | "info" | "auth" | "done";

export default function PayWindow({ onClose, onDone }: { onClose: () => void; onDone: (label: string) => void }) {
  const [step, setStep] = useState<Step>("company");
  const [company, setCompany] = useState("");
  const [no, setNo] = useState("");
  const [exp, setExp] = useState("");
  const [birth, setBirth] = useState("");
  const [pw, setPw] = useState("");
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState("");
  const [label, setLabel] = useState("");

  const fmtNo = (s: string) => s.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
  const fmtExp = (s: string) => { const d = s.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

  async function submit() {
    const miss: string[] = [];
    if (no.replace(/\D/g, "").length !== 16) miss.push("카드번호 16자리");
    if (!/^\d{2}\/\d{2}$/.test(exp)) miss.push("유효기간");
    if (!/^\d{6}$/.test(birth)) miss.push("생년월일 6자리");
    if (!/^\d{2}$/.test(pw)) miss.push("비밀번호 앞 2자리");
    if (!agree) miss.push("약관 동의");
    if (miss.length) { setErr(`확인해 주세요: ${miss.join(", ")}`); return; }
    setErr("");
    setStep("auth");
    const [r] = await Promise.all([saveCard({ number: no, expiry: exp, company }), new Promise((res) => setTimeout(res, 1200))]);
    if (!r.ok) { setErr(r.msg); setStep("info"); return; }
    setLabel(r.msg.replace(/를 등록했어요$/, ""));
    setStep("done");
  }

  return (
    <div className="modal-back" onClick={step === "auth" ? undefined : onClose}>
      <div className="modal pay-window" role="dialog" aria-modal="true" aria-label="카드 자동결제 등록" onClick={(e) => e.stopPropagation()}>
        <div className="pay-head">
          <div><p className="pay-brand">BEANLY 결제</p><p className="caption">카드 자동결제(정기결제) 등록</p></div>
          {step !== "auth" && <button type="button" className="caption" onClick={onClose}>닫기 ✕</button>}
        </div>
        <p className="test-badge">테스트 결제창 · 실제 카드사·PG로 연결되지 않아요</p>
        <ol className="pay-steps" aria-label="진행 단계">
          {["카드사 선택", "카드 정보", "승인"].map((t, i) => (
            <li key={t} data-on={(step === "company" && i === 0) || (step === "info" && i === 1) || ((step === "auth" || step === "done") && i === 2)}>{t}</li>
          ))}
        </ol>

        {step === "company" && (
          <div className="pay-companies">
            {COMPANIES.map((c) => (
              <button key={c} type="button" className="pay-company" onClick={() => { setCompany(c); setStep("info"); }}>{c}</button>
            ))}
          </div>
        )}

        {step === "info" && (
          <div className="form-rows">
            <p className="caption"><strong>{company}</strong> · <button type="button" className="caption" style={{ textDecoration: "underline" }} onClick={() => setStep("company")}>카드사 다시 고르기</button></p>
            <label>카드번호<input className="input" inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000" value={no} onChange={(e) => setNo(fmtNo(e.target.value))} /></label>
            <div className="pay-row">
              <label>유효기간<input className="input" inputMode="numeric" autoComplete="off" placeholder="MM/YY" value={exp} onChange={(e) => setExp(fmtExp(e.target.value))} /></label>
              <label>생년월일<input className="input" inputMode="numeric" autoComplete="off" placeholder="YYMMDD" maxLength={6} value={birth} onChange={(e) => setBirth(e.target.value.replace(/\D/g, ""))} /></label>
              <label>비밀번호 앞 2자리<input className="input" type="password" inputMode="numeric" autoComplete="off" placeholder="••" maxLength={2} value={pw} onChange={(e) => setPw(e.target.value.replace(/\D/g, ""))} /></label>
            </div>
            <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> 자동결제 이용 약관과 개인정보 처리에 동의해요(테스트)</label>
            <p className="caption">실제 카드번호는 넣지 마세요. 아무 16자리면 되고, 끝자리가 0000이면 결제 실패를 연습할 수 있어요. 생년월일·비밀번호는 저장하지 않아요.</p>
            {err && <p className="caption" role="alert" style={{ color: "var(--rose-500)" }}>{err}</p>}
            <button type="button" className="btn btn-primary btn-block" onClick={submit}>카드 등록하기</button>
          </div>
        )}

        {step === "auth" && (
          <div className="pay-auth" role="status"><span className="pay-spin" aria-hidden />{company}에 승인을 요청하고 있어요…</div>
        )}

        {step === "done" && (
          <div className="pay-auth">
            <p className="pay-ok">등록 완료</p>
            <p><strong>{label}</strong></p>
            <p className="caption">회차마다 이 카드로 결제돼요(테스트 모드라 실제 결제는 없어요).</p>
            <button type="button" className="btn btn-primary btn-block" onClick={() => onDone(label)}>확인</button>
          </div>
        )}
      </div>
    </div>
  );
}
