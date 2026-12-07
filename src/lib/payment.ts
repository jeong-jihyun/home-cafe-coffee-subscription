// 결제 모듈. 지금은 "테스트 모드"만 있다: 실제 카드사·PG로 돈이 오가지 않는다.
// 실제 PG(예: 토스페이먼츠 빌링)를 붙일 때는 PaymentProvider를 하나 더 만들고 getProvider()에서 고르면 된다.
// 카드번호 전체는 어디에도 저장하지 않는다(끝 4자리만 표시용으로 남김).

export const PAYMENT_MODE = "test" as const;

export type CardInput = { number: string; expiry: string; company?: string }; // expiry: MM/YY
export type Registered = { ok: true; billingKey: string; label: string } | { ok: false; msg: string };
export type Charged = { ok: true; txId: string } | { ok: false; msg: string };

export interface PaymentProvider {
  name: string;
  register(card: CardInput, userId: number, now: Date): Registered;
  charge(billingKey: string, amount: number, orderId: string): Charged;
  refund(txId: string): Charged;
}

const digits = (s: string) => s.replace(/\D/g, "");

export function checkCard(card: CardInput, now: Date): string[] {
  const err: string[] = [];
  const n = digits(card.number);
  if (n.length !== 16) err.push("카드번호 16자리");
  const m = /^(\d{2})\/(\d{2})$/.exec(card.expiry.trim());
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) err.push("유효기간(MM/YY)");
  else {
    const end = new Date(Date.UTC(2000 + Number(m[2]), Number(m[1]), 1)); // 만료 월의 다음 달 1일
    if (end <= now) err.push("지난 유효기간");
  }
  return err;
}

/** 테스트 결제사: 끝자리 0000 카드는 결제가 실패하도록 해서 실패 흐름을 연습할 수 있다. */
export const testProvider: PaymentProvider = {
  name: "test",
  register(card, userId, now) {
    const err = checkCard(card, now);
    if (err.length) return { ok: false, msg: `확인해 주세요: ${err.join(", ")}` };
    const last4 = digits(card.number).slice(-4);
    return { ok: true, billingKey: `test_bk_${userId}_${last4}_${now.getTime().toString(36)}`, label: `${card.company ? `테스트 ${card.company.slice(0, 10)}` : "테스트 카드"} ****${last4}` };
  },
  charge(billingKey, amount, orderId) {
    if (!billingKey.startsWith("test_bk_")) return { ok: false, msg: "등록된 결제 수단이 없어요" };
    if (amount < 0) return { ok: false, msg: "금액 오류" };
    if (/_0000_/.test(billingKey)) return { ok: false, msg: "카드 결제가 거절됐어요(테스트: 끝자리 0000 카드)" };
    return { ok: true, txId: `test_tx_${orderId}` };
  },
  refund(txId) {
    return txId.startsWith("test_tx_") ? { ok: true, txId: `${txId}_refund` } : { ok: false, msg: "환불할 결제를 찾지 못했어요" };
  },
};

export const getProvider = (): PaymentProvider => testProvider;

/** 회차별 주문번호(같은 회차는 같은 번호 → 두 번 결제되지 않게) */
export const orderId = (subId: number, round: number) => `BEANLY-${subId}-${round}`;
