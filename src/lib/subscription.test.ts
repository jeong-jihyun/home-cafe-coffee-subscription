import { describe, it, expect } from "vitest";
import * as S from "./subscription";
import { Bean, Profile, parseDate } from "./engine";
import beansJson from "../data/beans.json";

const B = (beansJson as Bean[]).slice(0, 6);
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
    expect(S.pricing(two, 200)).toMatchObject({ list: 19000, discount: 1900, total: 17100, gift: null });
    expect(S.pricing(two, 200, 4)).toMatchObject({ discount: 2280, rate: 0.12, gift: "드립백 샘플 3종" });
    expect(S.pricing(two, 200, 9).rate).toBe(0.15);
    expect(S.pricing(two, 200, 2, true).total).toBe(0);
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
    expect(S.beansFor(s, B, P, T, [{ bean_id: "ethiopia-yirgacheffe", score: 2 }])[0].id).not.toBe("ethiopia-yirgacheffe");
  });
});

describe("벤치마킹 기능", () => {
  it("배송일이 지나면 회차가 쌓이고 무료 회차는 끝난다", () => {
    const s = S.settle({ ...base, next_date: "2026-10-30", deliveries: 0, next_free: true }, T);
    expect(s.deliveries).toBe(1);
    expect(s.next_free).toBe(false);
  });
  it("첫 원두 보장: 1회차 받은 뒤 한 번만", () => {
    const one = { ...base, deliveries: 1 };
    const g = S.guarantee(one, T, ["brazil-dark"], B);
    expect(g).toMatchObject({ bean_ids: ["brazil-dark"], next_free: true });
    expect(() => S.guarantee(g, T, ["kenya-aa"], B)).toThrow(/한 번만/);
    expect(() => S.guarantee({ ...base, deliveries: 0 }, T, ["brazil-dark"], B)).toThrow();
  });
  it("평가 반영: 높게 준 원두 쪽으로 취향 이동", () => {
    const p = S.personalize(P, [{ bean_id: "brazil-dark", score: 5 }], B); // 산1 바5 쓴5
    expect(p).toMatchObject({ acidity: 3, body: 4, bitter: 4 }); // (4+1)/2→3(반올림 2.5→3), (2+5)/2→4, (2+5)/2→4
  });
  it("컬렉션 안에서만 고른다", () => {
    const pick = S.beansFor({ ...base, type: "curated", bean_ids: [] }, B, { ...P, method: "에스프레소" }, T, [], (b) => b.body >= 4);
    expect(pick[0].id).toBe("brazil-dark");
  });
});

describe("컬렉션 추출 방식", () => {
  it("내 추출 방식에 맞는 원두가 없어도 컬렉션 안에서 찾는다", () => {
    const pick = S.beansFor({ ...base, type: "curated", bean_ids: [], grams: 600 }, B, P, T, [], (b) => b.body >= 4);
    expect(pick[0]?.id).toBe("brazil-dark");
  });
});
