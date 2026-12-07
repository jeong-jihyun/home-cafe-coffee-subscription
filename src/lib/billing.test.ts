// DB 통합 시험: TEST_DATABASE_URL(로컬 Postgres)이 있을 때만 실행.
import { describe, it, expect, beforeAll } from "vitest";

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("회차 결제·송장(테스트 모드, 로컬 DB)", () => {
  let billing: typeof import("./billing"), store: typeof import("./store"), q: typeof import("./db").q, uid: number, subId: number;
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ q } = await import("./db"));
    store = await import("./store");
    billing = await import("./billing");
    await q("truncate users restart identity cascade");
    [{ id: uid }] = await q<{ id: number }>(`insert into users (provider, provider_id, name) values ('google','b1','결제') returning id`);
    subId = await store.createSub(uid, { type: "fixed", bean_ids: ["brazil-dark"], grams: 200, grind: "홀빈", cycle: "2주", next_date: "2026-11-13", status: "active", pause_until: null });
  });

  it("결제 수단이 없으면 실패로 기록, 송장 없음", async () => {
    const r = await billing.processRound(subId, "2026-11-11");
    expect(r.ok).toBe(false);
    expect((await billing.listPayments(subId))[0]).toMatchObject({ round: 1, status: "failed" });
    expect(await billing.listShipments(subId)).toEqual([]);
  });
  it("카드 등록 후 다시 처리하면 결제·송장, 두 번 눌러도 한 번만", async () => {
    await billing.registerCard(uid, { number: "4242424242424242", expiry: "12/30" });
    expect((await billing.getPaymentMethod(uid))!.label).toBe("테스트 카드 ****4242");
    expect((await billing.processRound(subId, "2026-11-11")).ok).toBe(true);
    expect((await billing.processRound(subId, "2026-11-11")).ok).toBe(true);
    const pays = await billing.listPayments(subId);
    expect(pays).toHaveLength(1);
    expect(pays[0].status).toBe("paid");
    expect(pays[0].amount).toBeGreaterThan(0);
    expect((await billing.listShipments(subId))[0].tracking_no).toBe(`TEST-${String(subId * 1000 + 1).padStart(8, "0")}`);
  });
  it("발송된 회차는 환불 불가", async () => {
    expect((await billing.refundRound(subId, 1)).ok).toBe(false);
  });
});
