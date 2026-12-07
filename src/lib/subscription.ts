// 구독 규칙(순수 함수). 결제·택배 연동 없음 — 상태와 일정만 계산한다.
import { Bean, CYCLES, Profile, iso, parseDate, priceFor, recommend } from "./engine";

export const DISCOUNT = 0.1;          // 구독 할인 10%
export const CHANGE_DEADLINE_DAYS = 2; // 배송 2일 전까지 건너뛰기·변경 가능
export const FIRST_AFTER_DAYS = 3;     // 첫 배송은 오늘+3일부터 선택 가능
export const PAUSE_WEEKS = [2, 4, 8] as const;
// 회차별 혜택(이디야 등 벤치마킹): 오래 구독할수록 할인↑, 4·8·12회차 선물
export const TIERS = [
  { from: 1, rate: 0.10, label: "1~3회차 10%" },
  { from: 4, rate: 0.12, label: "4~7회차 12%" },
  { from: 8, rate: 0.15, label: "8회차부터 15%" },
] as const;
export const GIFT_AT = [4, 8, 12];
export const GIFT_NAME = "드립백 샘플 3종";
export const discountRate = (round: number) => [...TIERS].reverse().find((t) => round >= t.from)!.rate;
export const TYPES = { fixed: "고정형", curated: "추천형", bundle: "묶음형" } as const;
export type SubType = keyof typeof TYPES;
export type Status = "active" | "paused" | "canceled";

export interface Sub {
  id?: number;
  type: SubType;
  bean_ids: string[]; // 고정형 1개, 묶음형 2~3개, 추천형은 비움(회차마다 취향으로 고름)
  grams: number;      // 원두 1종당 용량
  grind: string;      // "홀빈" 또는 추출 방식
  cycle: string;      // "1주"~"4주"
  next_date: string;  // YYYY-MM-DD
  status: Status;
  pause_until: string | null; // null + paused = 재개할 때까지
  collection?: string | null; // 추천형의 스타일 컬렉션
  deliveries?: number;        // 지난 배송 횟수(배송일이 지나면 +1)
  next_free?: boolean;        // 첫 원두 보장으로 다음 회차 무료
}
export const nextRound = (s: Pick<Sub, "deliveries">) => (s.deliveries ?? 0) + 1;

const DAY = 86400000;
const addDays = (s: string, n: number) => iso(new Date(parseDate(s).getTime() + n * DAY));
export const weekday = (s: string) => {
  let d = parseDate(s);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d = new Date(d.getTime() + DAY);
  return iso(d);
};
export const daysBetween = (a: string, b: string) => Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / DAY);
export const firstSelectable = (today: string) => weekday(addDays(today, FIRST_AFTER_DAYS));

export class RuleError extends Error {
  constructor(public code: "DEADLINE" | "STATE" | "INVALID", msg: string) { super(msg); }
}

export function validate(s: Pick<Sub, "type" | "bean_ids" | "grams" | "cycle">, beans: Bean[]): string[] {
  const err: string[] = [];
  if (!(s.type in TYPES)) err.push("구독 방식을 골라 주세요");
  if (!(s.cycle in CYCLES)) err.push("배송 주기는 1~4주 중 하나");
  if (!Number.isInteger(s.grams) || s.grams < 100) err.push("용량은 100g 이상");
  const known = new Set(beans.map((b) => b.id));
  if (s.bean_ids.some((id) => !known.has(id))) err.push("없는 원두가 포함됐어요");
  if (new Set(s.bean_ids).size !== s.bean_ids.length) err.push("같은 원두를 두 번 고를 수 없어요");
  if (s.type === "fixed" && s.bean_ids.length !== 1) err.push("고정형은 원두 1종을 골라 주세요");
  if (s.type === "bundle" && (s.bean_ids.length < 2 || s.bean_ids.length > 3)) err.push("묶음형은 원두 2~3종을 골라 주세요");
  return err;
}

/** 이번 회차에 보낼 원두. 추천형은 취향 1순위(추천 불가 시 빈 배열). */
export type RatingLite = { bean_id: string; score: number };

/** 평가 반영: 4점 이상 준 원두들의 맛 평균 쪽으로 취향을 반쯤 옮긴다. */
export function personalize(profile: Profile, ratings: RatingLite[], beans: Bean[]): Profile {
  const liked = ratings.filter((r) => r.score >= 4).map((r) => beans.find((b) => b.id === r.bean_id)).filter((b): b is Bean => !!b);
  if (!liked.length) return profile;
  const avg = (k: "acidity" | "body" | "bitter") => liked.reduce((a, b) => a + b[k], 0) / liked.length;
  const mix = (k: "acidity" | "body" | "bitter") => Math.min(5, Math.max(1, Math.round((profile[k] + avg(k)) / 2)));
  return { ...profile, acidity: mix("acidity"), body: mix("body"), bitter: mix("bitter") };
}

export function beansFor(s: Sub, beans: Bean[], profile: Profile, today: string, ratings: RatingLite[] = [], match?: (b: Bean) => boolean): Bean[] {
  if (s.type === "curated") {
    // 2점 이하로 평가한 원두는 빼고, 컬렉션이 있으면 그 안에서, 높게 평가한 원두 쪽으로 취향을 옮겨 고른다
    const disliked = ratings.filter((r) => r.score <= 2).map((r) => r.bean_id);
    const pool = beans.filter((b) => !disliked.includes(b.id!) && (!match || match(b)));
    const p = personalize(profile, ratings, beans);
    const decafOk = match ? { allow_decaf: true } : {};
    // 컬렉션은 스타일이 우선이라, 내 추출 방식에 맞는 원두가 없으면 다른 추출 방식으로도 찾아본다
    const methods = match ? [p.method, ...new Set(pool.flatMap((b) => b.methods))] : [p.method];
    let r;
    for (const m of methods) {
      try { r = recommend({ ...p, ...decafOk, method: m, grams: s.grams, cycle: s.cycle }, pool, parseDate(today), 1).recs[0]; } catch { r = undefined; }
      if (r) break;
    }
    return r ? [r.bean] : [];
  }
  return s.bean_ids.map((id) => beans.find((b) => b.id === id)).filter((b): b is Bean => !!b);
}

export function pricing(picked: Bean[], grams: number, round = 1, free = false) {
  const list = picked.reduce((sum, b) => sum + priceFor(b, grams), 0);
  const rate = discountRate(round);
  const discount = free ? list : Math.round((list * rate) / 10) * 10;
  return { list, discount, total: list - discount, rate: free ? 1 : rate, gift: GIFT_AT.includes(round) ? GIFT_NAME : null };
}

/** 일시정지 기간(pause_until = 배송 재개일)이 끝나면 자동 재개, 지난 배송일은 주기만큼 넘기고, 기간이 끝난 일시정지는 자동 재개한다(조회할 때 적용). */
export function settle(s: Sub, today: string): Sub {
  const out = { ...s };
  if (out.status === "paused" && out.pause_until && out.pause_until <= today) {
    out.status = "active";
    out.next_date = weekday(out.pause_until); // 일시정지 끝나는 날이 다음 배송일
    out.pause_until = null;
  }
  if (out.status === "active") {
    const step = CYCLES[out.cycle];
    while (out.next_date < today) {
      out.next_date = weekday(addDays(out.next_date, step));
      out.deliveries = (out.deliveries ?? 0) + 1; // 배송일이 지나면 한 회차가 끝난 것으로 센다
      out.next_free = false;
    }
  }
  return out;
}

export const canChange = (s: Sub, today: string) => s.status === "active" && daysBetween(today, s.next_date) >= CHANGE_DEADLINE_DAYS;

function needChangeable(s: Sub, today: string) {
  if (s.status !== "active") throw new RuleError("STATE", "진행 중인 구독에서만 할 수 있어요");
  if (!canChange(s, today)) throw new RuleError("DEADLINE", `배송 ${CHANGE_DEADLINE_DAYS}일 전이 지나 이번 회차는 바꿀 수 없어요`);
}

export function skip(s: Sub, today: string): Sub {
  needChangeable(s, today);
  return { ...s, next_date: weekday(addDays(s.next_date, CYCLES[s.cycle])) };
}

export function pause(s: Sub, today: string, weeks: number | null): Sub {
  if (s.status !== "active") throw new RuleError("STATE", "진행 중인 구독만 일시정지할 수 있어요");
  if (weeks !== null && !(PAUSE_WEEKS as readonly number[]).includes(weeks)) throw new RuleError("INVALID", "일시정지 기간을 골라 주세요");
  return { ...s, status: "paused", pause_until: weeks === null ? null : addDays(today, weeks * 7) };
}

export function resume(s: Sub, today: string): Sub {
  if (s.status !== "paused") throw new RuleError("STATE", "일시정지된 구독만 재개할 수 있어요");
  return { ...s, status: "active", pause_until: null, next_date: firstSelectable(today) };
}

/** 첫 원두 보장: 첫 배송을 받은 뒤(1회차 지남) 한 번, 다음 회차를 다른 원두로 무료 교환 */
export const canGuarantee = (s: Sub) => s.status === "active" && (s.deliveries ?? 0) === 1 && !s.next_free;
export function guarantee(s: Sub, today: string, beanIds: string[], beans: Bean[]): Sub {
  if (!canGuarantee(s)) throw new RuleError("STATE", "첫 원두 보장은 첫 배송을 받은 뒤 한 번만 쓸 수 있어요");
  const next = s.type === "curated" ? { ...s } : change(s, today, { bean_ids: beanIds }, beans);
  return { ...next, next_free: true };
}

export function cancel(s: Sub): Sub {
  if (s.status === "canceled") throw new RuleError("STATE", "이미 해지된 구독이에요");
  return { ...s, status: "canceled", pause_until: null };
}

export function change(s: Sub, today: string, patch: Partial<Pick<Sub, "bean_ids" | "grams" | "grind" | "cycle" | "next_date">>, beans: Bean[]): Sub {
  needChangeable(s, today);
  patch = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
  const next = { ...s, ...patch };
  const err = validate(next, beans);
  if (patch.next_date) {
    if (patch.next_date < firstSelectable(today)) err.push(`다음 배송일은 ${firstSelectable(today)} 이후로 골라 주세요`);
    next.next_date = weekday(patch.next_date);
  }
  if (err.length) throw new RuleError("INVALID", err.join(", "));
  return next;
}
