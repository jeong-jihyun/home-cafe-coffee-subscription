import { describe, it, expect } from "vitest";
import * as S from "./subscription";
import { Bean, Profile, parseDate } from "./engine";
import beansJson from "../data/beans.json";

const B = beansJson as Bean[];
const T = "2026-11-11"; // 수요일
const base: S.Sub = { type: "fixed", bean_ids: ["colombia-supremo"], grams: 200, grind: "홀빈", cycle: "2주", next_date: "2026-11-20", status: "active", pause_until: null };
const P: Profile = { acidity: 4, body: 2, bitter: 2, method: "핸드드립", cycle: "2주", grams: 200 };

describe("구독 규칙", () => {
  it("방식별 원두 개수 검사", () => {
    expect(S.validate(base, B)).toEqual([]);
    expect(S.validate({ ...base, type: "bundle" }, B).join()).toContain("2~3종");
    expect(S.validate({ ...base, type: "bundle", bean_ids: ["colombia-supremo", "brazil-dark"] }, B)).toEqual([]);
    expect(S.validate({ ...base, bean_ids: ["없는원두"] }, B).join()).toContain("없는 원두");
    expect(S.validate({ ...base, cycle: "격주" }, B).join()).toContain("1~4주");
  });
  it("구독 할인 10%, 묶음은 합산", () => {
    const two = S.beansFor({ ...base, type: "bundle", bean_ids: ["colombia-supremo", "brazil-dark"] }, B, P, T);
    expect(S.pricing(two, 200)).toEqual({ list: 19000, discount: 1900, total: 17100 });
  });
  it("추천형은 취향 1순위 원두", () => {
    expect(S.beansFor({ ...base, type: "curated", bean_ids: [] }, B, P, T)[0].id).toBe("ethiopia-yirgacheffe");
  });
  it("배송 2일 전까지만 건너뛰기", () => {
    expect(S.skip(base, T).next_date).toBe("2026-12-04");
    expect(() => S.skip({ ...base, next_date: "2026-11-12" }, T)).toThrow(/2일 전/);
  });
  it("일시정지 → 기간 끝나면 자동 재개, 직접 재개", () => {
    const p = S.pause(base, T, 2);
    expect(p).toMatchObject({ status: "paused", pause_until: "2026-11-25" });
    expect(S.settle(p, "2026-11-25")).toMatchObject({ status: "active", next_date: "2026-11-25", pause_until: null });
    const forever = S.pause(base, T, null);
    expect(S.settle(forever, "2027-01-01").status).toBe("paused");
    expect(S.resume(forever, T)).toMatchObject({ status: "active", next_date: "2026-11-16" }); // 오늘+3일=토 → 월
    expect(() => S.resume(base, T)).toThrow(/일시정지된/);
  });
  it("지난 배송일은 주기만큼 넘김(주말 보정)", () => {
    const s = S.settle({ ...base, next_date: "2026-10-30" }, T);
    expect(s.next_date >= T).toBe(true);
    expect([0, 6]).not.toContain(parseDate(s.next_date).getUTCDay());
  });
  it("구성 변경 검사와 해지", () => {
    expect(S.change(base, T, { grams: 400, cycle: "4주" }, B)).toMatchObject({ grams: 400, cycle: "4주" });
    expect(() => S.change(base, T, { next_date: "2026-11-12" }, B)).toThrow(/이후로/);
    expect(S.cancel(base).status).toBe("canceled");
    expect(() => S.pause(S.cancel(base), T, 2)).toThrow();
  });
});

describe("평가 반영", () => {
  it("2점 이하로 평가한 원두는 추천형에서 뺀다", () => {
    const s: S.Sub = { ...base, type: "curated", bean_ids: [] };
    expect(S.beansFor(s, B, P, T, ["ethiopia-yirgacheffe"])[0].id).not.toBe("ethiopia-yirgacheffe");
  });
});
