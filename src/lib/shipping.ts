// 택배 모듈. 지금은 "테스트 모드"만 있다: 실제 택배사에 접수되지 않고, 송장번호도 가짜(TEST-로 시작)다.
// 실제 연동 때는 issue()를 택배사·송장 대행 API로, track()을 배송 조회 API로 바꾸면 된다.

export const CARRIERS: Record<string, string> = { cj: "CJ대한통운", epost: "우체국택배", hanjin: "한진택배", lotte: "롯데택배" };
export const DEFAULT_CARRIER = "cj";

/** 테스트 송장번호: 구독·회차로 정해져 같은 회차는 같은 번호 */
export function issueTracking(subId: number, round: number): string {
  const n = String(subId * 1000 + round).padStart(8, "0");
  return `TEST-${n}`;
}

// 발송 후 지난 시간(시간 단위)에 따라 단계가 진행된다고 흉내 낸다.
const STEPS: { label: string; hours: number }[] = [
  { label: "송장 발급", hours: 0 },
  { label: "집하", hours: 6 },
  { label: "간선 이동", hours: 18 },
  { label: "배송 출발", hours: 30 },
  { label: "배송 완료", hours: 36 },
];

export type TrackEvent = { label: string; at: string; done: boolean };

export function track(shippedAt: string | Date, now: Date): { status: string; delivered: boolean; events: TrackEvent[] } {
  const start = new Date(shippedAt).getTime();
  const passed = (now.getTime() - start) / 3_600_000;
  const events = STEPS.map((s) => ({ label: s.label, at: new Date(start + s.hours * 3_600_000).toISOString(), done: passed >= s.hours }));
  const last = [...events].reverse().find((e) => e.done) ?? events[0];
  return { status: last.label, delivered: events[events.length - 1].done, events };
}
