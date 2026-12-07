// 취향 맞춤 원두 추천·신선도·배송 일정 (기존 Python coffeesub/core.py 이식). 결제·배송 연동 없음.

export const METHODS: Record<string, string> = {
  에스프레소: "아주 곱게",
  모카포트: "곱게",
  핸드드립: "중간",
  에어로프레스: "중간~중간 곱게",
  프렌치프레스: "굵게",
  콜드브루: "굵게",
};
export const CYCLES: Record<string, number> = { "1주": 7, "2주": 14, "3주": 21, "4주": 28 }; // 고객이 1~4주 중 선택
// 취향 진단 전 기본 취향(서버·브라우저 공용)
export const DEFAULT_PROFILE: Profile = { acidity: 4, body: 2, bitter: 2, method: "핸드드립", cycle: "2주", grams: 200 };
export const FRESH_MIN = 5, FRESH_MAX = 30, STALE = 45; // 로스팅 후 일수 기준(예시값)

export interface Profile {
  acidity: number; body: number; bitter: number;
  method: string; cycle: string; grams: number;
  decaf_only?: boolean; allow_decaf?: boolean;
}
export interface Bean {
  id?: string; name: string; roasted: string;
  acidity: number; body: number; bitter: number;
  methods: string[]; stock_g: number; price_per_200g: number; decaf?: boolean;
  origin?: string; region?: string; process?: string; roaster?: string; notes?: string[]; desc?: string;
}
export interface Rec {
  name: string; bean: Bean; score: number; match: number; days: number; fresh: string; price: number; reasons: string[];
}
export type Skipped = [string, string];

const DAY = 86400000;
export function parseDate(s: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error(`날짜 형식 오류: ${s}`);
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export const iso = (d: Date) => d.toISOString().slice(0, 10);
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);

export function checkProfile(p: Partial<Profile>): string[] {
  const err: string[] = [];
  for (const k of ["acidity", "body", "bitter"] as const) {
    const v = p[k];
    if (!isInt(v) || v < 1 || v > 5) err.push(`${k}는 1~5 정수여야 합니다`);
  }
  if (!p.method || !(p.method in METHODS)) err.push("추출 방식은 " + Object.keys(METHODS).join("/") + " 중 하나");
  if (!p.cycle || !(p.cycle in CYCLES)) err.push("배송 주기는 " + Object.keys(CYCLES).join("/") + " 중 하나");
  const g = p.grams ?? 0;
  if (!isInt(g) || g < 100) err.push("1회 용량은 100g 이상 정수");
  return err;
}

export const age = (b: Bean, today: Date) => Math.round((today.getTime() - parseDate(b.roasted).getTime()) / DAY);

/** 신선도 짧은 표시(배지·한 줄 문구용) */
export function shortFresh(label: string): string {
  if (label.startsWith("마시기")) return "마시기 좋음";
  if (label.startsWith("가스")) return "가스 빼는 중";
  if (label.includes("주의")) return "신선도 주의";
  if (label.includes("미래")) return "로스팅일 확인 필요";
  return "판매 제외";
}

export function freshness(days: number): string {
  if (days < 0) return "오류(로스팅일이 미래)";
  if (days > STALE) return "제외(너무 오래됨)";
  if (days < FRESH_MIN) return "가스 빼는 중(며칠 더 두면 좋음)";
  if (days <= FRESH_MAX) return "마시기 좋음";
  return "신선도 떨어짐(주의)";
}

export const distance = (p: Profile, b: Bean) =>
  Math.abs(p.acidity - b.acidity) + Math.abs(p.body - b.body) + Math.abs(p.bitter - b.bitter);

/** 취향 일치도(%): 세 맛 점수 차이 합(0~12)을 100~0%로 */
/** 영문 표기(id에서 만든다: ethiopia-yirgacheffe → Ethiopia Yirgacheffe) */
export const enName = (id = "") => id.split("-").map((w) => (w === "aa" || w === "png" ? w.toUpperCase() : w[0]?.toUpperCase() + w.slice(1))).join(" ");

export const matchPct = (dist: number) => Math.round((1 - dist / 12) * 100);

export const priceFor = (b: Bean, grams: number) => b.price_per_200g * Math.ceil(grams / 200);

export function recommend(p: Profile, beans: Bean[], today: Date, n = 2): { recs: Rec[]; skipped: Skipped[] } {
  const err = checkProfile(p);
  if (err.length) throw new Error(err.join("; "));
  const cand: [number, number, Bean][] = [];
  const skipped: Skipped[] = [];
  for (const b of beans) {
    const d = age(b, today);
    if (p.decaf_only && !b.decaf) { skipped.push([b.name, "디카페 아님"]); continue; }
    if (!p.decaf_only && b.decaf && !p.allow_decaf) { skipped.push([b.name, "디카페(요청 시에만 추천)"]); continue; }
    if (d < 0 || d > STALE) { skipped.push([b.name, freshness(d)]); continue; }
    if (b.stock_g < p.grams) { skipped.push([b.name, `재고 ${b.stock_g}g 부족`]); continue; }
    if (!b.methods.includes(p.method)) { skipped.push([b.name, `${p.method}에 맞지 않음`]); continue; }
    cand.push([distance(p, b), d, b]);
  }
  cand.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const recs = cand.slice(0, n).map(([dist, d, b]) => ({
    name: b.name, bean: b, score: 15 - dist, match: dist, days: d, fresh: freshness(d), price: priceFor(b, p.grams),
    reasons: [`취향 일치 ${matchPct(dist)}%`, `${p.method}에 맞음`, `재고 충분(${b.stock_g}g)`, `로스팅 후 ${d}일 · ${shortFresh(freshness(d))}`],
  }));
  return { recs, skipped };
}

export function schedule(p: Pick<Profile, "cycle">, start: string | Date, count = 4): Date[] {
  const s = typeof start === "string" ? parseDate(start) : start;
  const step = CYCLES[p.cycle];
  const out: Date[] = [];
  for (let i = 0; i < count; i++) {
    let d = new Date(s.getTime() + step * i * DAY);
    while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d = new Date(d.getTime() + DAY); // 주말 → 다음 월요일(예시)
    out.push(d);
  }
  return out;
}

export const grindNote = (method: string) =>
  `${method}: 분쇄도 ${METHODS[method]}. 홀빈으로 받고 마시기 직전에 가는 쪽이 향이 오래 갑니다.`;

export const DISCLAIMER = "취향 점수는 간단한 거리 계산이며 실제 맛을 보장하지 않습니다. 결제·배송은 연동하지 않았습니다.";
