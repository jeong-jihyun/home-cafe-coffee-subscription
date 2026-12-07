import { describe, it, expect } from "vitest";
import { cleanKeyword, parseJuso, searchJuso } from "./juso";

describe("주소 검색", () => {
  it("검색어 정리", () => {
    expect(cleanKeyword("  테헤란로  1 <script> ")).toBe("테헤란로 1 script");
    expect(cleanKeyword("강남 OR 1=1")).toBe("강남 11");
  });
  it("응답 해석", () => {
    const ok = parseJuso({ results: { common: { errorCode: "0", totalCount: "1" }, juso: [{ zipNo: "06236", roadAddrPart1: "서울특별시 강남구 테헤란로 152", jibunAddr: "서울특별시 강남구 역삼동 737", bdNm: "강남파이낸스센터" }] } });
    expect(ok).toEqual({ ok: true, total: 1, items: [{ zipcode: "06236", road: "서울특별시 강남구 테헤란로 152", jibun: "서울특별시 강남구 역삼동 737", building: "강남파이낸스센터" }] });
    expect(parseJuso({ results: { common: { errorCode: "E0001", errorMessage: "승인되지 않은 KEY 입니다." } } })).toMatchObject({ ok: false, msg: "승인되지 않은 KEY 입니다." });
  });
  it("키 없음·짧은 검색어", async () => {
    expect((await searchJuso("테헤란로", 1, "")).msg).toContain("준비 중");
    expect((await searchJuso("a", 1, "k")).msg).toContain("두 글자");
  });
});
