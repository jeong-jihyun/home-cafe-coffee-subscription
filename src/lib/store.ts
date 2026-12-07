import "server-only";
import { q } from "./db";
import { Profile } from "./engine";
import { Status, Sub, SubType, settle } from "./subscription";

export interface Address { name: string; phone: string; zipcode: string; addr1: string; addr2: string }
export interface SubEvent { event_type: string; before_json: Partial<Sub> | null; after_json: Partial<Sub> | null; created_at: string }

const d = (v: unknown) => (v as string | null); // date는 ::text로 받아 시간대 밀림을 막는다
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toSub = (r: any): Sub => ({
  id: r.id, type: r.type as SubType, bean_ids: r.bean_ids ?? [], grams: r.grams, grind: r.grind, cycle: r.cycle,
  next_date: d(r.next_date)!, status: r.status as Status, pause_until: d(r.pause_until),
  collection: r.collection ?? null, deliveries: r.deliveries ?? 0, next_free: !!r.next_free,
});

export async function getProfile(uid: number): Promise<Profile | null> {
  const [r] = await q<{ data: Profile }>(`select data from profiles where user_id = $1`, [uid]);
  return r?.data ?? null;
}
export async function saveProfile(uid: number, p: Profile) {
  await q(`insert into profiles (user_id, data) values ($1, $2) on conflict (user_id) do update set data = excluded.data, updated_at = now()`, [uid, JSON.stringify(p)]);
}

export async function getAddress(uid: number): Promise<Address | null> {
  const [r] = await q<Address>(`select name, phone, zipcode, addr1, addr2 from addresses where user_id = $1`, [uid]);
  return r ?? null;
}
export async function saveAddress(uid: number, a: Address) {
  await q(`insert into addresses (user_id, name, phone, zipcode, addr1, addr2, consent_at) values ($1,$2,$3,$4,$5,$6, now())
           on conflict (user_id) do update set name=excluded.name, phone=excluded.phone, zipcode=excluded.zipcode, addr1=excluded.addr1, addr2=excluded.addr2, updated_at=now()`,
    [uid, a.name, a.phone, a.zipcode, a.addr1, a.addr2]);
}

/** 조회할 때 지난 배송일·끝난 일시정지를 정리하고 바뀌었으면 저장한다. */
async function settled(row: unknown, today: string): Promise<Sub> {
  const s = toSub(row);
  const t = settle(s, today);
  if (t.next_date !== s.next_date || t.status !== s.status || t.pause_until !== s.pause_until || t.deliveries !== s.deliveries) await write(s, t, "auto");
  return t;
}

export async function listSubs(uid: number, today: string): Promise<Sub[]> {
  const rows = await q(`select id, type, bean_ids, grams, grind, cycle, next_date::text as next_date, status, pause_until::text as pause_until, collection, deliveries, next_free from subscriptions where user_id = $1 order by status = 'canceled', id desc`, [uid]);
  return Promise.all(rows.map((r) => settled(r, today)));
}
/** 본인 구독만 돌려준다(남의 구독이면 null). */
export async function getSub(uid: number, id: number, today: string): Promise<Sub | null> {
  const [r] = await q(`select id, type, bean_ids, grams, grind, cycle, next_date::text as next_date, status, pause_until::text as pause_until, collection, deliveries, next_free from subscriptions where id = $1 and user_id = $2`, [id, uid]);
  return r ? settled(r, today) : null;
}

export async function createSub(uid: number, s: Sub): Promise<number> {
  const [r] = await q<{ id: number }>(
    `insert into subscriptions (user_id, type, bean_ids, grams, grind, cycle, next_date, status, collection) values ($1,$2,$3,$4,$5,$6,$7,'active',$8) returning id`,
    [uid, s.type, s.bean_ids, s.grams, s.grind, s.cycle, s.next_date, s.collection ?? null]);
  await q(`insert into subscription_events (subscription_id, event_type, after_json) values ($1, 'create', $2)`, [r.id, JSON.stringify(s)]);
  return r.id;
}

export async function write(before: Sub, after: Sub, event: string) {
  await q(`update subscriptions set bean_ids=$2, grams=$3, grind=$4, cycle=$5, next_date=$6, status=$7, pause_until=$8, deliveries=$9, next_free=$10, updated_at=now() where id=$1`,
    [before.id, after.bean_ids, after.grams, after.grind, after.cycle, after.next_date, after.status, after.pause_until, after.deliveries ?? 0, !!after.next_free]);
  await q(`insert into subscription_events (subscription_id, event_type, before_json, after_json) values ($1,$2,$3,$4)`,
    [before.id, event, JSON.stringify(before), JSON.stringify(after)]);
}

export async function events(subId: number): Promise<SubEvent[]> {
  const rows = await q<SubEvent>(`select event_type, before_json, after_json, created_at from subscription_events where subscription_id = $1 order by id desc limit 30`, [subId]);
  return rows.map((r) => ({ ...r, created_at: new Date(r.created_at).toISOString() }));
}

/** 회원 탈퇴: users를 지우면 profiles·addresses·subscriptions(+events)·ratings가 함께 지워진다(on delete cascade). */
export async function deleteUser(uid: number) {
  await q(`delete from users where id = $1`, [uid]);
}
