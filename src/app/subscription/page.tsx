"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Pick = { name: string; grams: number; grind: string; price: number };

export default function Page() {
  const [pick, setPick] = useState<Pick | null>(null);
  useEffect(() => { try { setPick(JSON.parse(localStorage.getItem("beanly.pick") ?? "null")); } catch {} }, []);
  return (
    <main>
      <header className="topbar"><h1 className="h1">나의 구독</h1></header>
      <section className="section" style={{ marginTop: 0 }}>
        {pick ? (
          <div className="card">
            <p className="caption">담아 둔 원두</p>
            <p className="h2">{pick.name}</p>
            <p>{pick.grams}g · {pick.grind} · 1회 {pick.price.toLocaleString()}원</p>
          </div>
        ) : (
          <div className="card empty"><p className="h2">아직 담은 원두가 없어요</p><Link className="btn btn-ghost" href="/beans">원두 둘러보기</Link></div>
        )}
        <p className="notice" style={{ margin: "16px 0 0" }}>로그인, 배송 주기(1·2·3·4주) 선택, 구독 신청·건너뛰기·일시정지는 4단계에서 만들어져요.</p>
      </section>
    </main>
  );
}
