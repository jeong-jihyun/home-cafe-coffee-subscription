// 우정사업본부 우편번호 정보조회(도로명주소) API — data.go.kr 15000124. 서버에서만 호출한다.
export interface AddrItem { zipcode: string; road: string; jibun: string }
export interface AddrResult { ok: boolean; items: AddrItem[]; total: number; msg?: string }

const ENDPOINT = "http://openapi.epost.go.kr/postal/retrieveNewAdressAreaCdService/retrieveNewAdressAreaCdService/getNewAddressListAreaCd";
const PER_PAGE = 10;

export function cleanKeyword(q: string): string {
  return q.replace(/[%=><\[\]{}"';\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
}

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1]?.trim() ?? "";
const unescape = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/** XML 응답 해석. 정상은 cmmMsgHeader, 인증 오류는 OpenAPI_ServiceResponse로 온다. */
export function parsePost(xml: string): AddrResult {
  const authErr = tag(xml, "returnAuthMsg");
  if (authErr && authErr !== "NORMAL SERVICE.") {
    return { ok: false, items: [], total: 0, msg: /NOT_REGISTERED|KEY/i.test(authErr) ? "우편번호 API 키가 아직 승인되지 않았어요" : `우편번호 API 오류: ${authErr}` };
  }
  const header = tag(xml, "cmmMsgHeader");
  if (!header) return { ok: false, items: [], total: 0, msg: "우편번호 응답을 읽지 못했어요" };
  const code = tag(header, "returnCode") || "00";
  if (tag(header, "successYN") === "N" && code !== "00") {
    // 결과 없음은 오류가 아니라 0건으로 돌려준다.
    if (/없|NODATA/i.test(tag(header, "errMsg"))) return { ok: true, items: [], total: 0 };
    const err = unescape(tag(header, "errMsg"));
    if (/입력하십시오|입력하세요|검색방법|입력방법/.test(err)) return { ok: false, items: [], total: 0, msg: "번지나 건물번호까지 함께 입력해 주세요. 예) 도마동 123 · 도마로 12 · 35345" };
    if (/서비스키|SERVICE.?KEY/i.test(err)) return { ok: false, items: [], total: 0, msg: "우편번호 API 키가 아직 승인되지 않았어요" };
    return { ok: false, items: [], total: 0, msg: err || "우편번호 검색에 실패했어요" };
  }
  const items = [...xml.matchAll(/<newAddressListAreaCd>([\s\S]*?)<\/newAddressListAreaCd>/g)].map(([, b]) => ({
    zipcode: tag(b, "zipNo"), road: unescape(tag(b, "rnAdres") || tag(b, "lnmAdres")), jibun: unescape(tag(b, "lnmAdres")),
  }));
  return { ok: true, items, total: Number(tag(header, "totalCount")) || items.length };
}

/** 검색어 모양으로 검색 구분을 고른다: 숫자 5자리=우편번호, 동/읍/면/리로 끝나는 말=지번, 나머지=도로명 */
export function searchType(q: string): "post" | "dong" | "road" {
  if (/^\d{5}$/.test(q)) return "post";
  if (/(동|읍|면|리|가)(\s*\d+(-\d+)?)?$/.test(q) && !/(로|길)\s*\d/.test(q)) return "dong";
  return "road";
}

export async function searchPost(q: string, page = 1, key = process.env.POST_API_KEY): Promise<AddrResult> {
  if (!key) return { ok: false, items: [], total: 0, msg: "주소 검색 준비 중이에요" };
  const keyword = cleanKeyword(q);
  if (keyword.length < 2) return { ok: false, items: [], total: 0, msg: "두 글자 이상 입력해 주세요" };
  // data.go.kr의 Encoding 키(%가 들어 있음)를 넣어도 되도록 한 번 풀어서 쓴다.
  if (key.includes("%")) { try { key = decodeURIComponent(key); } catch {} }
  key = key.trim();
  const call = async (se: string) => {
    const url = `${ENDPOINT}?ServiceKey=${encodeURIComponent(key)}&searchSe=${se}&srchwrd=${encodeURIComponent(keyword)}&countPerPage=${PER_PAGE}&currentPage=${page}`;
    const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(6000) });
    return parsePost(await r.text());
  };
  try {
    const first = searchType(keyword);
    const r = await call(first);
    // 도로명으로 못 찾으면 동/건물명으로 한 번 더
    if (r.ok && r.total === 0 && first === "road") return await call("dong");
    return r;
  } catch {
    return { ok: false, items: [], total: 0, msg: "우편번호 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요" };
  }
}
