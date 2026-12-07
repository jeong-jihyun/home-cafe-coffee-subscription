import "server-only";
import { hasDb, q } from "./db";
import { Bean, METHODS, iso } from "./engine";
import { demoBeans, todayKST } from "./demo";

// 원두는 DB(beans)에 둔다. 처음 한 번은 샘플 6종을 오늘 기준 로스팅일로 넣는다. DB가 없으면 샘플을 그대로 쓴다.
export interface AdminBean extends Bean { active: boolean }
const COLS = `id, name, origin, region, process, roaster, notes, description as "desc", roasted::text as roasted, acidity, body, bitter, methods, stock_g, price_per_200g, decaf, active`;

let seeded: Promise<void> | null = null;
function seed() {
  if (!seeded) seeded = (async () => {
    // 샘플 원두 중 아직 없는 것만 넣는다(운영자가 고친 원두는 건드리지 않음)
    const have = new Set((await q<{ id: string }>(`select id from beans`)).map((r) => r.id));
    for (const b of demoBeans(todayKST())) if (!have.has(b.id!)) await upsertBean({ ...b, active: true });
  })().catch((e) => { seeded = null; throw e; });
  return seeded;
}

export async function getBeans(opts: { all?: boolean } = {}): Promise<AdminBean[]> {
  if (!hasDb()) return demoBeans().map((b) => ({ ...b, active: true }));
  await seed();
  return q<AdminBean>(`select ${COLS} from beans ${opts.all ? "" : "where active"} order by active desc, name`);
}
export async function getBean(id: string): Promise<AdminBean | null> {
  return (await getBeans({ all: true })).find((b) => b.id === id) ?? null;
}

export function checkBean(b: Partial<AdminBean>): string[] {
  const e: string[] = [];
  if (!b.id || !/^[a-z0-9-]{2,40}$/.test(b.id)) e.push("주소용 ID(영문 소문자·숫자·-)");
  if (!b.name?.trim()) e.push("원두 이름");
  if (!b.roasted || !/^\d{4}-\d{2}-\d{2}$/.test(b.roasted)) e.push("로스팅일");
  for (const k of ["acidity", "body", "bitter"] as const) if (!Number.isInteger(b[k]) || b[k]! < 1 || b[k]! > 5) e.push(`${{ acidity: "산미", body: "바디", bitter: "쓴맛" }[k]}(1~5)`);
  if (!b.methods?.length || b.methods.some((m) => !(m in METHODS))) e.push("추출 방식 1개 이상");
  if (!Number.isInteger(b.stock_g) || b.stock_g! < 0) e.push("재고(g, 0 이상)");
  if (!Number.isInteger(b.price_per_200g) || b.price_per_200g! < 1000) e.push("200g 가격(1,000원 이상)");
  return e;
}

export async function upsertBean(b: AdminBean) {
  await q(`insert into beans (id, name, origin, region, process, roaster, notes, description, roasted, acidity, body, bitter, methods, stock_g, price_per_200g, decaf, active)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
           on conflict (id) do update set name=excluded.name, origin=excluded.origin, region=excluded.region, process=excluded.process, roaster=excluded.roaster,
             notes=excluded.notes, description=excluded.description, roasted=excluded.roasted, acidity=excluded.acidity, body=excluded.body, bitter=excluded.bitter,
             methods=excluded.methods, stock_g=excluded.stock_g, price_per_200g=excluded.price_per_200g, decaf=excluded.decaf, active=excluded.active, updated_at=now()`,
    [b.id, b.name.trim(), b.origin ?? "", b.region ?? "", b.process ?? "", b.roaster ?? "", b.notes ?? [], b.desc ?? "", b.roasted,
     b.acidity, b.body, b.bitter, b.methods, b.stock_g, b.price_per_200g, !!b.decaf, b.active]);
}

/** 앞으로 days일 동안 배송할 원두별 용량(로스팅 계획용). 추천형은 회차마다 바뀌어 따로 센다. */
export async function roastPlan(days = 14): Promise<{ bean_id: string; grams: number; deliveries: number }[]> {
  const today = iso(todayKST());
  const rows = await q<{ type: string; bean_ids: string[]; grams: number; next_date: string }>(
    `select type, bean_ids, grams, next_date::text as next_date from subscriptions where status = 'active' and next_date <= ($1::date + $2::int)`, [today, days]);
  const m = new Map<string, { grams: number; deliveries: number }>();
  for (const r of rows) {
    const ids = r.type === "curated" ? ["(추천형)"] : r.bean_ids;
    for (const id of ids) { const x = m.get(id) ?? { grams: 0, deliveries: 0 }; x.grams += r.grams; x.deliveries++; m.set(id, x); }
  }
  return [...m].map(([bean_id, v]) => ({ bean_id, ...v })).sort((a, b) => b.grams - a.grams);
}

// ── 커피 평가 ──
export interface Rating { bean_id: string; score: number; note: string; created_at: string }
export async function myRatings(uid: number): Promise<Rating[]> {
  return q<Rating>(`select bean_id, score, note, created_at::text as created_at from ratings where user_id = $1 order by created_at desc`, [uid]);
}
export async function rateBean(uid: number, beanId: string, score: number, note: string) {
  await q(`insert into ratings (user_id, bean_id, score, note) values ($1,$2,$3,$4)
           on conflict (user_id, bean_id) do update set score=excluded.score, note=excluded.note, created_at=now()`, [uid, beanId, score, note.trim().slice(0, 200)]);
}
export async function beanStats(beanId: string): Promise<{ avg: number; count: number }> {
  const [r] = await q<{ avg: number | null; count: number }>(`select round(avg(score)::numeric, 1)::float as avg, count(*)::int as count from ratings where bean_id = $1`, [beanId]);
  return { avg: r?.avg ?? 0, count: r?.count ?? 0 };
}
