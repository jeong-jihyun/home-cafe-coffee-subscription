import { describe, it, expect } from "vitest";
import * as E from "./engine";
import beansJson from "../data/beans.json";

const B = (beansJson as E.Bean[]).slice(0, 6); // 기존 Python 시험과 같은 6종
const P: E.Profile = { acidity: 4, body: 2, bitter: 2, method: "핸드드립", cycle: "2주", grams: 200 };
const T = E.parseDate("2026-11-11");
const names = (r: E.Rec[]) => r.map((x) => x.name);

describe("추천 엔진 (Python 테스트 이식)", () => {
  it("가장 비슷한 원두가 먼저", () => {
    const { recs } = E.recommend(P, B, T);
    expect(recs[0].name).toBe("에티오피아 예가체프");
    expect(recs[0].match).toBe(2);
    expect(recs[0].match).toBeLessThanOrEqual(recs[1].match);
  });
  it("거리 계산", () => expect(E.distance(P, B[0])).toBe(2));
  it("오래됨·재고·추출 방식 제외 + 사유", () => {
    const d = Object.fromEntries(E.recommend(P, B, T).skipped);
    expect(d["케냐 AA"]).toContain("제외(너무 오래됨)");
    expect(d["과테말라 안티구아"]).toContain("재고 100g 부족");
    expect(d["브라질 다크"]).toContain("맞지 않음");
  });
  it("신선도 라벨 경계", () => {
    expect(E.freshness(2).startsWith("가스")).toBe(true);
    expect(E.shortFresh(E.freshness(2))).toBe("가스 빼는 중");
    expect(E.freshness(10)).toBe("마시기 좋음");
    expect(E.freshness(35)).toContain("주의");
    expect(E.freshness(60).startsWith("제외")).toBe(true);
    expect(E.freshness(-1)).toContain("미래");
  });
  it("디카페는 기본 제외, 요청 시 허용", () => {
    const { recs, skipped } = E.recommend(P, B, T);
    expect(names(recs)).not.toContain("디카페 콜롬비아");
    expect(Object.fromEntries(skipped)["디카페 콜롬비아"]).toContain("디카페(요청");
    expect(E.recommend({ ...P, allow_decaf: true }, B, T).recs[0].name).toBe("디카페 콜롬비아");
  });
  it("디카페만", () => expect(names(E.recommend({ ...P, decaf_only: true }, B, T).recs)).toEqual(["디카페 콜롬비아"]));
  it("용량별 가격", () => expect(E.recommend({ ...P, grams: 400 }, B, T).recs[0].price).toBe(24000));
  it("배송일: 주말 보정·주기", () => {
    const ds = E.schedule(P, "2026-11-14");
    expect(E.iso(ds[0])).toBe("2026-11-16");
    expect(ds.every((d) => d.getUTCDay() !== 0 && d.getUTCDay() !== 6)).toBe(true);
    expect(ds.length).toBe(4);
    for (const [c, n] of [["1주", 7], ["3주", 21], ["4주", 28]] as const) {
      const m = E.schedule({ cycle: c }, "2026-11-02");
      expect((m[1].getTime() - E.parseDate("2026-11-02").getTime()) / 86400000).toBe(n);
    }
    expect(E.checkProfile({ ...P, cycle: "격주" }).join()).toContain("배송 주기");
  });
  it("잘못된 프로필은 오류를 모아서 알림", () => {
    expect(() => E.recommend({ ...P, acidity: 9, method: "뭐든" }, B, T)).toThrow(/acidity[\s\S]*추출 방식/);
  });
  it("미래 로스팅일 제외", () => {
    const { recs, skipped } = E.recommend(P, [{ ...B[0], roasted: "2026-12-01" }], T);
    expect(recs).toEqual([]);
    expect(skipped[0][1]).toContain("미래");
  });
  it("추천에는 항상 이유가 함께", () => {
    const { recs } = E.recommend(P, B, T);
    expect(recs.every((r) => r.reasons.length > 0)).toBe(true);
    expect(E.grindNote("핸드드립")).toContain("중간");
  });
});
