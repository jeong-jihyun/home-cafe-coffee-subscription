// 소비량 계산기: 하루 잔 수 → 1주 사용량 → 신선도(개봉 후 3주 안)를 지키는 주기·용량 추천
export const GRAMS_PER_CUP: Record<string, number> = { 에스프레소: 18, 모카포트: 15, 핸드드립: 15, 에어로프레스: 15, 프렌치프레스: 15, 콜드브루: 20 };
export const BAG_SIZES = [200, 400, 600, 1000];
export const FRESH_WEEKS = 3; // 원두는 개봉 후 2~3주면 산화가 진행된다

export interface Plan { cycleWeeks: number; grams: number; weeklyUse: number; leftover: number; note: string }

export function suggestPlan(cupsPerDay: number, method: string, people = 1): Plan | null {
  if (!(cupsPerDay > 0) || !(people > 0)) return null;
  const weeklyUse = Math.round(cupsPerDay * people * 7 * (GRAMS_PER_CUP[method] ?? 15));
  const options: Plan[] = [];
  for (let w = 1; w <= 4; w++) {
    const need = weeklyUse * w;
    const grams = BAG_SIZES.find((g) => g >= need);
    if (!grams) continue;
    options.push({ cycleWeeks: w, grams, weeklyUse, leftover: grams - need, note: "" });
  }
  if (!options.length) return { cycleWeeks: 1, grams: 1000, weeklyUse, leftover: 0, note: "사용량이 많아 1주마다 1kg으로도 부족해요. 구독을 2개로 나눠 보세요." };
  // 신선도 기간 안에서, 남는 양이 가장 적고(낭비↓) 주기가 긴(배송↓) 것을 고른다
  const fresh = options.filter((o) => o.cycleWeeks <= FRESH_WEEKS);
  const pool = fresh.length ? fresh : options;
  const best = pool.sort((a, b) => a.leftover / a.grams - b.leftover / b.grams || b.cycleWeeks - a.cycleWeeks)[0];
  best.note = best.leftover > best.weeklyUse ? "조금 남을 수 있어요. 남으면 '다음 배송 건너뛰기'를 활용하세요." : "다 마실 즈음 다음 원두가 도착해요.";
  return best;
}
