import beansJson from "@/data/beans.json";
import { Bean, iso, parseDate } from "./engine";

// 샘플 원두의 로스팅일은 2026-11-11 기준으로 작성됨. 운영자 화면(5단계)이 생기기 전까지는
// 오늘 날짜 기준으로 같은 간격만큼 옮겨서 보여 준다(데모용).
const SAMPLE_BASE = "2026-11-11";

export function todayKST(): Date {
  return parseDate(new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10));
}

export function demoBeans(today: Date = todayKST()): Bean[] {
  const shift = today.getTime() - parseDate(SAMPLE_BASE).getTime();
  return (beansJson as Bean[]).map((b) => ({ ...b, roasted: iso(new Date(parseDate(b.roasted).getTime() + shift)) }));
}
