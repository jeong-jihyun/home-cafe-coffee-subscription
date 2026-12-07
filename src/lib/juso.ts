// 행정안전부 도로명주소 검색 API(business.juso.go.kr) — 서버에서만 호출한다.
export interface JusoItem { zipcode: string; road: string; jibun: string; building: string }
export interface JusoResult { ok: boolean; items: JusoItem[]; total: number; msg?: string }

const BAD = /[%=><\[\]]|\b(OR|SELECT|INSERT|DELETE|UPDATE|CREATE|DROP|EXEC|UNION|FETCH|DECLARE|TRUNCATE)\b/gi;
/** API 규칙: 특수문자·SQL 예약어 제거, 2글자 이상 */
export function cleanKeyword(q: string): string {
  return q.replace(BAD, "").replace(/\s+/g, " ").trim().slice(0, 80);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseJuso(data: any): JusoResult {
  const common = data?.results?.common;
  if (!common) return { ok: false, items: [], total: 0, msg: "주소 검색 응답을 읽지 못했어요" };
  if (common.errorCode !== "0") return { ok: false, items: [], total: 0, msg: common.errorMessage || "주소 검색에 실패했어요" };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items = (data.results.juso ?? []).map((j: any) => ({ zipcode: j.zipNo, road: j.roadAddrPart1 || j.roadAddr, jibun: j.jibunAddr, building: j.bdNm || "" }));
  return { ok: true, items, total: Number(common.totalCount) || 0 };
}

export async function searchJuso(q: string, page = 1, key = process.env.JUSO_API_KEY): Promise<JusoResult> {
  if (!key) return { ok: false, items: [], total: 0, msg: "주소 검색 준비 중이에요" };
  const keyword = cleanKeyword(q);
  if (keyword.length < 2) return { ok: false, items: [], total: 0, msg: "두 글자 이상 입력해 주세요" };
  const url = new URL("https://business.juso.go.kr/addrlink/addrLinkApi.do");
  Object.entries({ confmKey: key, currentPage: String(page), countPerPage: "10", keyword, resultType: "json" }).forEach(([k, v]) => url.searchParams.set(k, v));
  try {
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    return parseJuso(await r.json());
  } catch {
    return { ok: false, items: [], total: 0, msg: "주소 검색 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요" };
  }
}
