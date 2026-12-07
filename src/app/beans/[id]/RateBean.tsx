"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { rate } from "@/app/actions";
import type { Rating } from "@/lib/beans";

export default function RateBean({ beanId, stats, mine, loggedIn }: { beanId: string; stats: { avg: number; count: number }; mine: Rating | null; loggedIn: boolean }) {
  const [score, setScore] = useState(mine?.score ?? 0);
  const [note, setNote] = useState(mine?.note ?? "");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <section className="section">
      <div className="section-head"><h2 className="h2">커피 평가</h2><span className="caption">{stats.count ? `★ ${stats.avg} · ${stats.count}명` : "아직 평가가 없어요"}</span></div>
      <div className="card form-rows">
        {!loggedIn ? <p className="caption">마셔 본 원두를 평가하려면 <Link href={`/login?next=/beans/${beanId}`} style={{ textDecoration: "underline" }}>로그인</Link>해 주세요.</p> : <>
          <div className="stars" role="radiogroup" aria-label="별점">
            {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={score === n} aria-label={`${n}점`} className={n <= score ? "on" : ""} onClick={() => setScore(n)}>★</button>)}
          </div>
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="한 줄 메모 (선택) 예) 라떼로 마시니 좋았어요" />
          <button className="btn btn-primary" disabled={!score || pending} onClick={() => start(async () => setMsg((await rate(beanId, score, note)).msg))}>{mine ? "평가 수정" : "평가 남기기"}</button>
          {msg && <p className="caption" role="status">{msg}</p>}
          <p className="caption">2점 이하로 평가한 원두는 추천형 구독에서 빼고 골라 드려요.</p>
        </>}
      </div>
    </section>
  );
}
