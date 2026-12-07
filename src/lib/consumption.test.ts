import { describe, it, expect } from "vitest";
import { suggestPlan } from "./consumption";

describe("소비량 계산기", () => {
  it("하루 1잔 핸드드립 → 남는 양이 가장 적은 3주 400g", () => {
    expect(suggestPlan(1, "핸드드립")).toMatchObject({ weeklyUse: 105, cycleWeeks: 3, grams: 400 });
  });
  it("하루 2잔 에스프레소 2명 → 신선도 3주 안", () => {
    const p = suggestPlan(2, "에스프레소", 2)!;
    expect(p.weeklyUse).toBe(504);
    expect(p.cycleWeeks).toBeLessThanOrEqual(3);
    expect(p.grams).toBeGreaterThanOrEqual(p.weeklyUse * p.cycleWeeks);
  });
  it("너무 많으면 안내", () => {
    expect(suggestPlan(10, "콜드브루", 4)!.note).toContain("2개로");
    expect(suggestPlan(0, "핸드드립")).toBeNull();
  });
});
