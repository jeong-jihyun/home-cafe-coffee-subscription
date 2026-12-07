import { describe, it, expect } from "vitest";
import { checkCard, testProvider, orderId } from "./payment";
import { issueTracking, track } from "./shipping";

const now = new Date("2026-12-07T00:00:00Z");
describe("테스트 결제", () => {
  it("카드 확인: 16자리·유효기간", () => {
    expect(checkCard({ number: "4242 4242 4242 4242", expiry: "12/28" }, now)).toEqual([]);
    expect(checkCard({ number: "4242", expiry: "13/28" }, now)).toEqual(["카드번호 16자리", "유효기간(MM/YY)"]);
    expect(checkCard({ number: "4242424242424242", expiry: "11/26" }, now)).toEqual(["지난 유효기간"]);
  });
  it("등록하면 끝 4자리만 남고, 결제·환불이 된다", () => {
    const r = testProvider.register({ number: "4242424242421234", expiry: "12/28" }, 7, now);
    expect(r.ok && r.label).toBe("테스트 카드 ****1234");
    if (!r.ok) throw new Error();
    expect(r.billingKey).not.toContain("424242424242");
    const c = testProvider.charge(r.billingKey, 10000, orderId(3, 1));
    expect(c).toEqual({ ok: true, txId: "test_tx_BEANLY-3-1" });
    expect(testProvider.refund("test_tx_BEANLY-3-1").ok).toBe(true);
  });
  it("끝자리 0000 카드는 결제 실패", () => {
    const r = testProvider.register({ number: "4242424242420000", expiry: "12/28" }, 7, now);
    if (!r.ok) throw new Error();
    expect(testProvider.charge(r.billingKey, 10000, "x").ok).toBe(false);
  });
});

describe("테스트 택배", () => {
  it("송장번호는 구독·회차로 정해진다", () => {
    expect(issueTracking(12, 3)).toBe("TEST-00012003");
  });
  it("시간이 지나면 단계가 진행된다", () => {
    const at = "2026-12-07T00:00:00Z";
    expect(track(at, new Date("2026-12-07T01:00:00Z")).status).toBe("송장 발급");
    expect(track(at, new Date("2026-12-07T20:00:00Z")).status).toBe("간선 이동");
    const done = track(at, new Date("2026-12-09T00:00:00Z"));
    expect(done.delivered).toBe(true);
    expect(done.status).toBe("배송 완료");
  });
});
