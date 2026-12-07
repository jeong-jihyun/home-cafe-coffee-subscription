// DB 통합 시험: TEST_DATABASE_URL(로컬 Postgres)이 있을 때만 실행.
import { describe, it, expect, beforeAll } from "vitest";

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("원두·평가 저장소(로컬 DB)", () => {
  let B: typeof import("./beans"), q: typeof import("./db").q, uid: number;
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ q } = await import("./db"));
    B = await import("./beans");
    await q("truncate users restart identity cascade"); await q("truncate beans, ratings");
    [{ id: uid }] = await q<{ id: number }>(`insert into users (provider, provider_id, name) values ('google','1','운영자') returning id`);
  });
  it("처음 조회 때 샘플 30종이 들어간다", async () => {
    const beans = await B.getBeans();
    expect(beans.length).toBe(30);
    expect(beans[0].roasted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it("등록·수정·숨김", async () => {
    const nb = { id: "honduras", name: "온두라스", roasted: "2026-12-01", acidity: 3, body: 3, bitter: 2, methods: ["핸드드립"], stock_g: 500, price_per_200g: 11000, active: true };
    expect(B.checkBean(nb)).toEqual([]);
    expect(B.checkBean({ ...nb, id: "Bad ID", methods: [] }).join()).toContain("ID");
    await B.upsertBean(nb);
    await B.upsertBean({ ...nb, stock_g: 300, active: false });
    expect((await B.getBean("honduras"))).toMatchObject({ stock_g: 300, active: false });
    expect((await B.getBeans()).some((b) => b.id === "honduras")).toBe(false);
    expect((await B.getBeans({ all: true })).some((b) => b.id === "honduras")).toBe(true);
  });
  it("평가 저장·수정·평균", async () => {
    await B.rateBean(uid, "brazil-dark", 2, "너무 써요");
    await B.rateBean(uid, "brazil-dark", 1, "");
    expect(await B.myRatings(uid)).toMatchObject([{ bean_id: "brazil-dark", score: 1 }]);
    expect(await B.beanStats("brazil-dark")).toEqual({ avg: 1, count: 1 });
  });
  it("로스팅 계획: 14일 안 진행 중 구독만", async () => {
    await q(`insert into subscriptions (user_id, type, bean_ids, grams, grind, cycle, next_date) values ($1,'bundle',$2,200,'홀빈','2주', current_date + 3), ($1,'fixed',$3,400,'홀빈','2주', current_date + 30)`, [uid, ["brazil-dark", "kenya-aa"], ["brazil-dark"]]);
    expect(await B.roastPlan(14)).toEqual(expect.arrayContaining([{ bean_id: "brazil-dark", grams: 200, deliveries: 1 }, { bean_id: "kenya-aa", grams: 200, deliveries: 1 }]));
  });
});
