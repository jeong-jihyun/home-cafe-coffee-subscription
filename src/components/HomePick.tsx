"use client";
import Link from "next/link";
import { Bean, parseDate, recommend } from "@/lib/engine";
import { useProfile } from "@/lib/profile";

export default function HomePick({ beans, today }: { beans: Bean[]; today: string }) {
  const { profile, saved } = useProfile();
  const pick = recommend(profile, beans, parseDate(today), 1).recs[0];
  if (!pick) return null;
  return (
    <div className="hero" style={{ marginTop: 20 }}>
      <span className="hero-tag">★ {saved ? "내 취향 추천" : "이번 달의 추천"}</span>
      <strong className="h1">{pick.name}</strong>
      <span>{pick.bean.notes?.join(" · ")}</span>
      <span style={{ fontSize: 13, opacity: 0.9 }}>추천 이유: {pick.reasons.slice(0, 2).join(", ")}</span>
      <Link className="btn btn-block" href={`/beans/${pick.bean.id}`}>이번 원두 만나보기 ›</Link>
    </div>
  );
}
