import "server-only";
import { q } from "./db";
import { getProfile, getSub } from "./store";
import { getBeans, myRatings } from "./beans";
import { DEFAULT_PROFILE, checkProfile } from "./engine";
import { RuleError, beansFor, nextRound, pricing } from "./subscription";
import { collectionById } from "@/data/collections";
import { CardInput, getProvider, orderId } from "./payment";
import { CARRIERS, DEFAULT_CARRIER, issueTracking } from "./shipping";

// 결제·배송 기록(테스트 모드). 실제 돈·택배는 움직이지 않는다.

export type PayMethod = { provider: string; label: string };
export type Payment = { id: number; round: number; amount: number; status: "paid" | "failed" | "refunded"; message: string; created_at: string };
export type Shipment = { round: number; carrier: string; tracking_no: string; shipped_at: string };

export async function getPaymentMethod(uid: number): Promise<(PayMethod & { billing_key: string }) | null> {
  const [r] = await q<PayMethod & { billing_key: string }>(`select provider, label, billing_key from payment_methods where user_id = $1`, [uid]);
  return r ?? null;
}

export async function registerCard(uid: number, card: CardInput, now = new Date()): Promise<PayMethod> {
  const p = getProvider();
  const r = p.register(card, uid, now);
  if (!r.ok) throw new RuleError("INVALID", r.msg);
  await q(`insert into payment_methods (user_id, provider, label, billing_key) values ($1,$2,$3,$4)
           on conflict (user_id) do update set provider = excluded.provider, label = excluded.label, billing_key = excluded.billing_key, created_at = now()`,
    [uid, p.name, r.label, r.billingKey]);
  return { provider: p.name, label: r.label };
}

export async function removeCard(uid: number) {
  await q(`delete from payment_methods where user_id = $1`, [uid]);
}

export async function listPayments(subId: number): Promise<Payment[]> {
  const rows = await q<Payment>(`select id, round, amount, status, message, created_at from payments where subscription_id = $1 order by round desc`, [subId]);
  return rows.map((r) => ({ ...r, created_at: new Date(r.created_at).toISOString() }));
}

export async function listShipments(subId: number): Promise<Shipment[]> {
  const rows = await q<Shipment>(`select round, carrier, tracking_no, shipped_at from shipments where subscription_id = $1 order by round desc`, [subId]);
  return rows.map((r) => ({ ...r, shipped_at: new Date(r.shipped_at).toISOString() }));
}

/** 회차 금액: 구독 상세 화면과 같은 방식으로 계산 */
async function roundAmount(uid: number, sub: Awaited<ReturnType<typeof getSub>> & object, today: string) {
  const [beans, ratings, saved] = await Promise.all([getBeans(), myRatings(uid), getProfile(uid)]);
  const profile = saved && checkProfile(saved).length === 0 ? saved : DEFAULT_PROFILE;
  const picked = beansFor(sub, beans, profile, today, ratings, collectionById(sub.collection)?.match);
  return pricing(picked, sub.grams, nextRound(sub), !!sub.next_free).total;
}

export type RoundResult = { ok: boolean; msg: string; round: number };

/** 운영자: 다음 회차를 결제하고(테스트) 송장을 발급한다(테스트). 같은 회차를 두 번 눌러도 두 번 결제되지 않는다. */
export async function processRound(subId: number, today: string, carrier = DEFAULT_CARRIER, now = new Date()): Promise<RoundResult> {
  const [owner] = await q<{ user_id: number }>(`select user_id from subscriptions where id = $1`, [subId]);
  if (!owner) throw new RuleError("STATE", "구독을 찾을 수 없어요");
  const sub = await getSub(owner.user_id, subId, today);
  if (!sub) throw new RuleError("STATE", "구독을 찾을 수 없어요");
  if (sub.status !== "active") throw new RuleError("STATE", "진행 중인 구독만 처리할 수 있어요");
  if (!CARRIERS[carrier]) throw new RuleError("STATE", "택배사를 골라 주세요");
  const round = nextRound(sub);

  const [prev] = await q<{ status: string }>(`select status from payments where subscription_id = $1 and round = $2`, [subId, round]);
  if (prev?.status === "refunded") return { ok: false, msg: `${round}회차는 환불된 회차예요`, round };
  if (prev?.status !== "paid") {
    const amount = await roundAmount(owner.user_id, sub, today);
    const method = await getPaymentMethod(owner.user_id);
    const p = getProvider();
    const r = method ? p.charge(method.billing_key, amount, orderId(subId, round)) : { ok: false as const, msg: "등록된 결제 수단이 없어요" };
    await q(`insert into payments (subscription_id, user_id, round, amount, status, provider, tx_id, message) values ($1,$2,$3,$4,$5,$6,$7,$8)
             on conflict (subscription_id, round) do update set amount = excluded.amount, status = excluded.status, tx_id = excluded.tx_id, message = excluded.message, updated_at = now()`,
      [subId, owner.user_id, round, amount, r.ok ? "paid" : "failed", p.name, r.ok ? r.txId : null, r.ok ? "" : r.msg]);
    if (!r.ok) return { ok: false, msg: `${round}회차 결제 실패: ${r.msg}`, round };
  }
  await q(`insert into shipments (subscription_id, round, carrier, tracking_no, shipped_at) values ($1,$2,$3,$4,$5) on conflict (subscription_id, round) do nothing`,
    [subId, round, carrier, issueTracking(subId, round), now.toISOString()]);
  return { ok: true, msg: `${round}회차 결제 완료·송장 ${issueTracking(subId, round)} 발급(테스트)`, round };
}

/** 운영자: 발송 전 회차 결제를 환불(테스트). 이미 송장이 나간 회차는 환불하지 않는다. */
export async function refundRound(subId: number, round: number): Promise<RoundResult> {
  const [pay] = await q<{ status: string; tx_id: string | null }>(`select status, tx_id from payments where subscription_id = $1 and round = $2`, [subId, round]);
  if (!pay || pay.status !== "paid" || !pay.tx_id) return { ok: false, msg: "환불할 결제가 없어요", round };
  const [ship] = await q(`select 1 from shipments where subscription_id = $1 and round = $2`, [subId, round]);
  if (ship) return { ok: false, msg: "이미 발송된 회차는 환불할 수 없어요", round };
  const r = getProvider().refund(pay.tx_id);
  if (!r.ok) return { ok: false, msg: r.msg, round };
  await q(`update payments set status = 'refunded', updated_at = now() where subscription_id = $1 and round = $2`, [subId, round]);
  return { ok: true, msg: `${round}회차 결제를 환불했어요(테스트)`, round };
}

/** 운영자 화면: 배송일이 가까운(오늘~3일 뒤) 진행 중 구독과 이번 회차 처리 상태 */
export async function dueRounds(today: string, days = 3) {
  return q<{ id: number; email: string | null; next_date: string; round: number; pay: string | null; tracking_no: string | null; method: string | null }>(
    `select s.id, u.email, s.next_date::text as next_date, s.deliveries + 1 as round, p.status as pay, sh.tracking_no, pm.label as method
       from subscriptions s join users u on u.id = s.user_id
       left join payments p on p.subscription_id = s.id and p.round = s.deliveries + 1
       left join shipments sh on sh.subscription_id = s.id and sh.round = s.deliveries + 1
       left join payment_methods pm on pm.user_id = s.user_id
      where s.status = 'active' and s.next_date >= $1::date and s.next_date <= ($1::date + $2::int) order by s.next_date, s.id`, [today, days]);
}

/** 배송 조회: 송장번호로 찾기(개인정보는 돌려주지 않음) */
export async function findShipment(trackingNo: string): Promise<(Shipment & { subscription_id: number }) | null> {
  const no = trackingNo.trim().toUpperCase();
  if (!/^TEST-\d{8}$/.test(no)) return null;
  const [r] = await q<Shipment & { subscription_id: number }>(`select subscription_id, round, carrier, tracking_no, shipped_at from shipments where tracking_no = $1`, [no]);
  return r ? { ...r, shipped_at: new Date(r.shipped_at).toISOString() } : null;
}
