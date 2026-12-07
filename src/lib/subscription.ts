// 구독 규칙(순수 함수). 결제·택배 연동 없음 — 상태와 일정만 계산한다.
import { Bean, CYCLES, Profile, iso, parseDate, priceFor, recommend } from "./engine";

export const DISCOUNT = 0.1;          // 구독 할인 10%
export const CHANGE_DEADLINE_DAYS = 2; // 배송 2일 전까지 건너뛰기·변경 가능
export const FIRST_AFTER_DAYS = 3;     // 첫 배송은 오늘+3일부터 선택 가능
export const PAUSE_WEEKS = [2, 4, 8] as const;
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
}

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
export function beansFor(s: Sub, beans: Bean[], profile: Profile, today: string, disliked: string[] = []): Bean[] {
  if (s.type === "curated") {
    // 내가 2점 이하로 평가한 원두는 추천형에서 뺀다
    const pool = beans.filter((b) => !disliked.includes(b.id!));
    const r = recommend({ ...profile, grams: s.grams, cycle: s.cycle }, pool, parseDate(today), 1).recs[0];
    return r ? [r.bean] : [];
  }
  return s.bean_ids.map((id) => beans.find((b) => b.id === id)).filter((b): b is Bean => !!b);
}

export function pricing(picked: Bean[], grams: number) {
  const list = picked.reduce((sum, b) => sum + priceFor(b, grams), 0);
  const discount = Math.round((list * DISCOUNT) / 10) * 10;
  return { list, discount, total: list - discount };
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
    while (out.next_date < today) out.next_date = weekday(addDays(out.next_date, step));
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
