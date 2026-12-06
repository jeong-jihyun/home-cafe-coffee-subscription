"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bean, METHODS, grindNote, priceFor } from "@/lib/engine";

const GRAMS = [200, 400, 600, 1000];

export default function BeanOptions({ bean, blocked }: { bean: Bean; blocked: string | null }) {
  const router = useRouter();
  const [grams, setGrams] = useState(200);
  const [grind, setGrind] = useState("홀빈");
  const lack = bean.stock_g < grams;
  const reason = blocked ?? (lack ? `현재 재고가 ${bean.stock_g}g이라 선택한 ${grams}g 구성은 준비할 수 없어요.` : null);

  const add = () => {
    try { localStorage.setItem("beanly.pick", JSON.stringify({ beanId: bean.id, name: bean.name, grams, grind, price: priceFor(bean, grams) })); } catch {}
    router.push("/subscription");
  };

  return (
    <section className="section">
      <h2 className="h2" style={{ marginBottom: 12 }}>구성 선택</h2>
      <div className="card form-rows">
        <label>용량
          <select value={grams} onChange={(e) => setGrams(Number(e.target.value))}>
            {GRAMS.map((g) => <option key={g} value={g}>{g}g</option>)}
          </select>
        </label>
        <label>분쇄
          <select value={grind} onChange={(e) => setGrind(e.target.value)}>
            <option value="홀빈">홀빈(원두 그대로)</option>
            {Object.keys(METHODS).map((m) => <option key={m} value={m}>{m}용 · {METHODS[m]}</option>)}
          </select>
        </label>
        <p className="caption">{grind === "홀빈" ? "홀빈으로 받고 마시기 직전에 갈면 향이 오래 가요." : grindNote(grind)}</p>
        {grind !== "홀빈" && !bean.methods.includes(grind) && (
          <p className="caption" style={{ color: "var(--amber-500)" }}>▲ 이 원두는 {grind}보다 {bean.methods.join("·")}에 더 잘 맞아요.</p>
        )}
      </div>
      <div className="buy-bar">
        <div><span className="caption">1회 금액</span><p className="h2">{priceFor(bean, grams).toLocaleString()}원</p></div>
        <button className="btn btn-primary" disabled={!!reason} onClick={add}>정기배송에 담기</button>
      </div>
      {reason && <p className="caption" role="status" style={{ color: "var(--rose-500)", marginTop: 8 }}>✕ {reason}</p>}
      <p className="caption" style={{ marginTop: 8 }}>결제와 배송 예약은 서비스 연동 후 이용할 수 있어요. 지금은 구독 신청만 저장돼요(4단계).</p>
    </section>
  );
}
