import { parseDate } from "./engine";

const WD = ["일", "월", "화", "수", "목", "금", "토"];
export const fmtDate = (s: string) => { const d = parseDate(s); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${WD[d.getUTCDay()]})`; };
export const won = (n: number) => `${n.toLocaleString()}원`;
export const STATUS_LABEL = { active: "진행 중", paused: "일시정지", canceled: "해지됨" } as const;
