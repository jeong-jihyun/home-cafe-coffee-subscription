// DB 통합 시험: TEST_DATABASE_URL(로컬 Postgres)이 있을 때만 실행.
import { describe, it, expect, beforeAll } from "vitest";
import * as S from "./subscription";

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("구독 저장소(로컬 DB)", () => {
  let store: typeof import("./store"), q: typeof import("./db").q, uid: number, other: number;
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ q } = await import("./db"));
    store = await import("./store");
    await q("truncate users restart identity cascade");
    [{ id: uid }] = await q<{ id: number }>(`insert into users (provider, provider_id, name) values ('kakao','111','홍길동') returning id`);
    [{ id: other }] = await q<{ id: number }>(`insert into users (provider, provider_id, name) values ('naver','222','남') returning id`);
  });

  it("구독 생성 → 조회 → 건너뛰기 → 이력", async () => {
    const s: S.Sub = { type: "bundle", bean_ids: ["colombia-supremo", "brazil-dark"], grams: 200, grind: "홀빈", cycle: "2주", next_date: "2026-11-20", status: "active", pause_until: null };
    const id = await store.createSub(uid, s);
    const got = await store.getSub(uid, id, "2026-11-11");
    expect(got).toMatchObject({ bean_ids: ["colombia-supremo", "brazil-dark"], next_date: "2026-11-20", status: "active" });
    await store.write(got!, S.skip(got!, "2026-11-11"), "skip");
    expect((await store.getSub(uid, id, "2026-11-11"))!.next_date).toBe("2026-12-04");
    expect((await store.events(id)).map((e) => e.event_type)).toEqual(["skip", "create"]);
  });
  it("남의 구독은 볼 수 없음", async () => {
    const [{ id }] = await q<{ id: number }>(`select id from subscriptions limit 1`);
    expect(await store.getSub(other, id, "2026-11-11")).toBeNull();
    expect(await store.listSubs(other, "2026-11-11")).toEqual([]);
  });
  it("지난 배송일은 조회 때 자동 정리 + 이력", async () => {
    const list = await store.listSubs(uid, "2026-12-20");
    expect(list[0].next_date >= "2026-12-20").toBe(true);
    expect((await store.events(list[0].id!))[0].event_type).toBe("auto");
  });
  it("배송지·취향 저장", async () => {
    await store.saveAddress(uid, { name: "홍길동", phone: "010-1234-5678", zipcode: "06236", addr1: "서울 강남구 테헤란로 1", addr2: "101호" });
    expect((await store.getAddress(uid))!.zipcode).toBe("06236");
    await store.saveProfile(uid, { acidity: 1, body: 5, bitter: 5, method: "에스프레소", cycle: "4주", grams: 200 });
    expect((await store.getProfile(uid))!.method).toBe("에스프레소");
  });
});

describe.skipIf(!url)("회원 탈퇴(로컬 DB)", () => {
  it("탈퇴하면 구독·배송지·취향이 함께 지워진다", async () => {
    const { q } = await import("./db");
    const store = await import("./store");
    const [{ id }] = await q<{ id: number }>(`insert into users (provider, provider_id) values ('naver','bye') returning id`);
    await store.saveAddress(id, { name: "a", phone: "010-1111-2222", zipcode: "12345", addr1: "x", addr2: "" });
    await store.createSub(id, { type: "fixed", bean_ids: ["brazil-dark"], grams: 200, grind: "홀빈", cycle: "2주", next_date: "2026-12-20", status: "active", pause_until: null });
    await store.deleteUser(id);
    const [{ n }] = await q<{ n: number }>(`select (select count(*) from addresses where user_id=$1) + (select count(*) from subscriptions where user_id=$1) as n`, [id]);
    expect(Number(n)).toBe(0);
  });
});
