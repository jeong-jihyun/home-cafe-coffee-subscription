"use client";
import { useState, useTransition } from "react";
import { deleteAccount } from "@/app/actions";

export default function Withdraw() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <button className="caption" style={{ textDecoration: "underline", marginTop: 16 }} onClick={() => setOpen(true)}>회원 탈퇴</button>
      {open && (
        <div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <p className="h2">회원 탈퇴</p>
            <p className="caption">탈퇴하면 취향 진단 결과, 배송지, 모든 구독과 변경 이력, 커피 평가가 바로 지워지고 되돌릴 수 없어요.</p>
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="확인을 위해 '탈퇴'를 입력해 주세요" />
            <button className="btn btn-primary btn-block danger-fill" disabled={pending || text.trim() !== "탈퇴"} onClick={() => start(async () => { const r = await deleteAccount(text); if (r && !r.ok) setMsg(r.msg); })}>탈퇴하기</button>
            <button className="btn btn-block" onClick={() => setOpen(false)}>닫기</button>
            {msg && <p role="alert" className="caption" style={{ color: "var(--rose-500)" }}>{msg}</p>}
          </div>
        </div>
      )}
    </>
  );
}
