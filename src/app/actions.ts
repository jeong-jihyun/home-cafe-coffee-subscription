"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth, isAdmin, signIn, signOut } from "@/auth";
import { todayKST } from "@/lib/demo";
import { AdminBean, checkBean, getBean, getBeans, rateBean, upsertBean } from "@/lib/beans";
import { Profile, checkProfile, iso } from "@/lib/engine";
import * as store from "@/lib/store";
import * as S from "@/lib/subscription";
import { collectionById } from "@/data/collections";
import * as billing from "@/lib/billing";
import type { CardInput } from "@/lib/payment";

export type Result = { ok: true; msg: string } | { ok: false; msg: string };

async function uid(): Promise<number> {
  const s = await auth();
  const id = Number(s?.user?.id);
  if (!id) throw new S.RuleError("STATE", "로그인이 필요해요");
  return id;
}
const today = () => iso(todayKST());
const fail = (e: unknown): Result => ({ ok: false, msg: e instanceof S.RuleError ? e.message : "처리하지 못했어요. 잠시 후 다시 시도해 주세요." });

export async function login(provider: string, next: string) {
  await signIn(provider, { redirectTo: next.startsWith("/") ? next : "/" });
}
export async function logout() {
  await signOut({ redirectTo: "/" });
}

export async function syncProfile(local: Profile | null): Promise<Profile | null> {
  try {
    const id = await uid();
    if (local && checkProfile(local).length === 0) { await store.saveProfile(id, local); return local; }
    return await store.getProfile(id);
  } catch { return null; }
}

const PHONE = /^01[016789]-?\d{3,4}-?\d{4}$/;
function checkAddress(a: store.Address, consent: boolean): string[] {
  const e: string[] = [];
  if (!a.name?.trim()) e.push("받는 분 이름");
  if (!PHONE.test(a.phone ?? "")) e.push("휴대폰 번호(010-0000-0000)");
  if (!/^\d{5}$/.test(a.zipcode ?? "") || !a.addr1?.trim()) e.push("주소 검색");
  if (!consent) e.push("개인정보 수집·이용 동의");
  return e;
}

export async function saveAddress(a: store.Address, consent: boolean): Promise<Result> {
  try {
    const e = checkAddress(a, consent);
    if (e.length) return { ok: false, msg: `확인해 주세요: ${e.join(", ")}` };
    await store.saveAddress(await uid(), { ...a, name: a.name.trim(), addr2: a.addr2?.trim() ?? "" });
    revalidatePath("/my");
    return { ok: true, msg: "배송지를 저장했어요" };
  } catch (e) { return fail(e); }
}

export async function createSubscription(input: Pick<S.Sub, "type" | "bean_ids" | "grams" | "grind" | "cycle" | "next_date" | "collection">, address: store.Address | null, consent: boolean, card: CardInput | null = null): Promise<Result> {
  let id: number;
  try {
    const user = await uid();
    const t = today();
    const s: S.Sub = { ...input, collection: input.type === "curated" && collectionById(input.collection) ? input.collection : null, bean_ids: input.type === "curated" ? [] : input.bean_ids, status: "active", pause_until: null, next_date: S.weekday(input.next_date) };
    const err = S.validate(s, await getBeans());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.next_date) || input.next_date < S.firstSelectable(t)) err.push(`첫 배송일은 ${S.firstSelectable(t)} 이후`);
    const saved = await store.getAddress(user);
    if (!saved) {
      if (!address) err.push("배송지");
      else { const e = checkAddress(address, consent); if (e.length) err.push(...e); else await store.saveAddress(user, address); }
    }
    if (err.length) return { ok: false, msg: `확인해 주세요: ${err.join(", ")}` };
    if (!(await billing.getPaymentMethod(user))) {
      if (!card) return { ok: false, msg: "확인해 주세요: 결제 수단(테스트 카드)" };
      await billing.registerCard(user, card);
    }
    id = await store.createSub(user, s);
  } catch (e) { return fail(e); }
  revalidatePath("/subscription");
  redirect(`/subscription/${id}?created=1`);
}

type Op = { kind: "guarantee"; bean_ids: string[] } | { kind: "skip" } | { kind: "pause"; weeks: number | null } | { kind: "resume" } | { kind: "cancel" }
  | { kind: "change"; patch: Partial<Pick<S.Sub, "bean_ids" | "grams" | "grind" | "cycle" | "next_date">> };
const DONE: Record<Op["kind"], string> = { guarantee: "다음 회차를 무료로 바꿔 드릴게요", skip: "다음 배송을 건너뛰었어요", pause: "구독을 일시정지했어요", resume: "구독을 다시 시작했어요", cancel: "구독을 해지했어요", change: "구성을 변경했어요" };

export async function updateSubscription(id: number, op: Op): Promise<Result> {
  try {
    const user = await uid();
    const t = today();
    const s = await store.getSub(user, id, t);
    if (!s) return { ok: false, msg: "구독을 찾을 수 없어요" };
    const after =
      op.kind === "skip" ? S.skip(s, t)
      : op.kind === "pause" ? S.pause(s, t, op.weeks)
      : op.kind === "resume" ? S.resume(s, t)
      : op.kind === "cancel" ? S.cancel(s)
      : op.kind === "guarantee" ? S.guarantee(s, t, op.bean_ids, await getBeans())
      : S.change(s, t, op.patch, await getBeans());
    await store.write(s, after, op.kind);
    revalidatePath(`/subscription/${id}`);
    revalidatePath("/subscription");
    return { ok: true, msg: DONE[op.kind] };
  } catch (e) { return fail(e); }
}

// ── 커피 평가 ──
export async function rate(beanId: string, score: number, note: string): Promise<Result> {
  try {
    if (!Number.isInteger(score) || score < 1 || score > 5) return { ok: false, msg: "별점을 골라 주세요" };
    const user = await uid();
    if (!(await getBeans({ all: true })).some((b) => b.id === beanId)) return { ok: false, msg: "없는 원두예요" };
    await rateBean(user, beanId, score, note ?? "");
    revalidatePath(`/beans/${beanId}`); revalidatePath("/my");
    return { ok: true, msg: score <= 2 ? "평가를 저장했어요. 추천형 구독에서는 이 원두를 빼고 골라 드려요" : "평가를 저장했어요" };
  } catch (e) { return fail(e); }
}

// ── 운영자 ──
async function admin() {
  const s = await auth();
  if (!isAdmin(s?.user?.email)) throw new S.RuleError("STATE", "운영자만 할 수 있어요");
}
export async function saveBeanAction(b: AdminBean, isNew: boolean): Promise<Result> {
  try {
    await admin();
    const clean: AdminBean = { ...b, id: b.id?.trim().toLowerCase(), notes: (b.notes ?? []).map((n) => n.trim()).filter(Boolean).slice(0, 5) };
    const err = checkBean(clean);
    if (err.length) return { ok: false, msg: `확인해 주세요: ${err.join(", ")}` };
    const exists = await getBean(clean.id!);
    if (isNew && exists) return { ok: false, msg: "같은 ID의 원두가 이미 있어요" };
    if (!isNew && !exists) return { ok: false, msg: "원두를 찾을 수 없어요" };
    await upsertBean(clean);
    revalidatePath("/admin"); revalidatePath("/beans"); revalidatePath("/");
    return { ok: true, msg: isNew ? "원두를 등록했어요" : "저장했어요" };
  } catch (e) { return fail(e); }
}

// ── 결제 수단(테스트 모드: 실제 결제 없음) ──
export async function saveCard(card: CardInput): Promise<Result> {
  try {
    const m = await billing.registerCard(await uid(), card);
    revalidatePath("/my");
    return { ok: true, msg: `${m.label}를 등록했어요` };
  } catch (e) { return fail(e); }
}
export async function deleteCard(): Promise<Result> {
  try {
    await billing.removeCard(await uid());
    revalidatePath("/my");
    return { ok: true, msg: "결제 수단을 지웠어요" };
  } catch (e) { return fail(e); }
}

// ── 운영자: 회차 결제·송장 발급 / 환불 (테스트 모드) ──
export async function processRoundAction(subId: number, carrier: string): Promise<Result> {
  try {
    await admin();
    const r = await billing.processRound(subId, today(), carrier);
    revalidatePath("/admin/rounds"); revalidatePath(`/subscription/${subId}`);
    return { ok: r.ok, msg: r.msg };
  } catch (e) { return fail(e); }
}
export async function refundRoundAction(subId: number, round: number): Promise<Result> {
  try {
    await admin();
    const r = await billing.refundRound(subId, round);
    revalidatePath("/admin/rounds"); revalidatePath(`/subscription/${subId}`);
    return { ok: r.ok, msg: r.msg };
  } catch (e) { return fail(e); }
}

// ── 회원 탈퇴: 계정과 취향·배송지·구독·이력·평가를 모두 지운다(복구 불가) ──
export async function deleteAccount(confirmText: string): Promise<Result> {
  try {
    if (confirmText.trim() !== "탈퇴") return { ok: false, msg: "확인란에 '탈퇴'를 입력해 주세요" };
    await store.deleteUser(await uid());
  } catch (e) { return fail(e); }
  await signOut({ redirectTo: "/?bye=1" });
  return { ok: true, msg: "탈퇴했어요" };
}
