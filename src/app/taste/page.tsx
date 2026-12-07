"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CYCLES, METHODS, Profile, checkProfile } from "@/lib/engine";
import { DEFAULT_PROFILE, loadProfile, saveProfile } from "@/lib/profile";
import BeanImage from "@/components/BeanImage";
import { syncProfile } from "@/app/actions";

const STYLES = [
  { key: "bright", title: "산뜻한 산미", sub: "상큼하고 깔끔한 맛", img: "taste-bright.jpg", v: { acidity: 5, body: 2, bitter: 1 } },
  { key: "balanced", title: "고소한 밸런스", sub: "부드럽고 균형 잡힌 맛", img: "taste-balanced.jpg", v: { acidity: 3, body: 3, bitter: 2 } },
  { key: "body", title: "묵직한 바디", sub: "진하고 깊은 맛", img: "taste-body.jpg", v: { acidity: 1, body: 5, bitter: 5 } },
];
const SLIDERS = [
  { k: "acidity", label: "산미", lo: "은은하게", hi: "상큼하게" },
  { k: "body", label: "바디", lo: "가볍게", hi: "묵직하게" },
  { k: "bitter", label: "쓴맛", lo: "적게", hi: "진하게" },
] as const;
const DECAF = [
  { k: "no", label: "일반 원두만" },
  { k: "allow", label: "디카페인도 괜찮아요" },
  { k: "only", label: "디카페인만" },
] as const;
const GRAMS = [200, 400, 600, 1000];
const TOTAL = 4;

export default function TastePage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [style, setStyle] = useState<string | null>(null);
  const [p, setP] = useState<Profile>(DEFAULT_PROFILE);
  useEffect(() => { const s = loadProfile(); if (s) setP(s); }, []);
  const decaf = p.decaf_only ? "only" : p.allow_decaf ? "allow" : "no";
  const set = (patch: Partial<Profile>) => setP((x) => ({ ...x, ...patch }));

  const canNext = step !== 1 || style !== null;
  const next = () => {
    if (step < TOTAL) return setStep(step + 1);
    if (checkProfile(p).length) return;
    saveProfile(p);
    syncProfile(p).catch(() => {});
    router.push("/taste/result");
  };

  return (
    <main className="quiz-wrap">
      <aside className="quiz-aside">
        <BeanImage file="taste-intro.jpg" label="커피 취향 찾기" className="quiz-aside-img" />
        <p className="h2">질문 4개면 충분해요</p>
        <ul className="quiz-gets">
          <li><strong>30가지 원두 순위</strong><span className="caption">내 취향과 몇 % 맞는지</span></li>
          <li><strong>추천·제외 이유</strong><span className="caption">왜 골랐고 왜 뺐는지</span></li>
          <li><strong>분쇄도와 레시피</strong><span className="caption">내 추출 도구에 맞춰</span></li>
          <li><strong>알맞은 주기·용량</strong><span className="caption">마시는 양으로 계산</span></li>
        </ul>
        <p className="caption">결과는 이 기기에 저장되고, 로그인하면 계정에도 남아요.</p>
      </aside>
      <div className="quiz">
      <header className="topbar">
        {step > 1 ? <button onClick={() => setStep(step - 1)} aria-label="이전 단계">‹ 이전</button> : <span />}
        <span className="h2">커피 취향 찾기</span>
        <span className="caption">{step} / {TOTAL}</span>
      </header>
      <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step}><i style={{ width: `${(step / TOTAL) * 100}%` }} /></div>

      <section className="section">
        {step === 1 && (
          <fieldset>
            <legend className="h1 q-title">어떤 맛을 좋아하세요?</legend>
            <div className="style-list">
              {STYLES.map((s) => (
                <label key={s.key} className="style-opt" data-on={style === s.key}>
                  <input type="radio" name="style" checked={style === s.key} onChange={() => { setStyle(s.key); set(s.v); }} />
                  <BeanImage file={s.img} label={s.title} className="style-img" />
                  <span><strong>{s.title}</strong><br /><span className="caption">{s.sub}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {step === 2 && (
          <div>
            <h1 className="h1 q-title">조금 더 자세히 맞춰 볼까요?</h1>
            <div className="card">
              {SLIDERS.map((s) => (
                <label key={s.k} className="slider">
                  <span className="slider-head"><strong>{s.label}</strong><span className="h2">{p[s.k]}</span></span>
                  <input type="range" min={1} max={5} step={1} value={p[s.k]} onChange={(e) => set({ [s.k]: Number(e.target.value) })} aria-valuetext={`${s.label} ${p[s.k]}점`} />
                  <span className="slider-ends caption"><span>{s.lo}</span><span>{s.hi}</span></span>
                </label>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <fieldset>
            <legend className="h1 q-title">집에서 어떻게 내려 드세요?</legend>
            <div className="chips">
              {Object.keys(METHODS).map((m) => (
                <button key={m} type="button" className="chip-btn lg" aria-pressed={p.method === m} onClick={() => set({ method: m })}>{m}</button>
              ))}
            </div>
            <p className="caption" style={{ marginTop: 12 }}>추천 분쇄도: {METHODS[p.method]}</p>
          </fieldset>
        )}

        {step === 4 && (
          <div className="form-stack">
            <h1 className="h1 q-title">받는 방법을 골라 주세요</h1>
            <fieldset><legend className="h2">디카페인</legend>
              <div className="chips">{DECAF.map((d) => (
                <button key={d.k} type="button" className="chip-btn lg" aria-pressed={decaf === d.k}
                  onClick={() => set({ decaf_only: d.k === "only", allow_decaf: d.k === "allow" })}>{d.label}</button>
              ))}</div>
            </fieldset>
            <fieldset><legend className="h2">배송 주기</legend>
              <div className="chips">{Object.keys(CYCLES).map((c) => (
                <button key={c} type="button" className="chip-btn lg" aria-pressed={p.cycle === c} onClick={() => set({ cycle: c })}>{c}마다</button>
              ))}</div>
            </fieldset>
            <fieldset><legend className="h2">1회 용량</legend>
              <div className="chips">{GRAMS.map((g) => (
                <button key={g} type="button" className="chip-btn lg" aria-pressed={p.grams === g} onClick={() => set({ grams: g })}>{g}g</button>
              ))}</div>
            </fieldset>
          </div>
        )}

        <button className="btn btn-primary btn-block" style={{ marginTop: 28 }} disabled={!canNext} onClick={next}>
          {step < TOTAL ? "다음으로 ›" : "추천 받기"}
        </button>
        {!canNext && <p className="caption" style={{ marginTop: 8 }}>하나를 골라 주세요.</p>}
      </section>
      </div>
    </main>
  );
}
