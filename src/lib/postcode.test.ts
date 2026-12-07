import { describe, it, expect } from "vitest";
import { cleanKeyword, parsePost, searchPost, searchType } from "./postcode";

const OK = `<?xml version="1.0" encoding="UTF-8"?><NewAddressListResponse><cmmMsgHeader><requestMsgId></requestMsgId><responseMsgId></responseMsgId><responseTime>20261207</responseTime><successYN>Y</successYN><returnCode>00</returnCode><errMsg></errMsg><totalCount>2</totalCount><countPerPage>10</countPerPage><totalPage>1</totalPage><currentPage>1</currentPage></cmmMsgHeader>
<newAddressListAreaCd><zipNo>06236</zipNo><lnmAdres>서울특별시 강남구 역삼동 737 강남파이낸스센터</lnmAdres><rnAdres>서울특별시 강남구 테헤란로 152 (역삼동, 강남파이낸스센터)</rnAdres></newAddressListAreaCd>
<newAddressListAreaCd><zipNo>06234</zipNo><lnmAdres>서울특별시 강남구 역삼동 823</lnmAdres><rnAdres>서울특별시 강남구 테헤란로 134 (역삼동)</rnAdres></newAddressListAreaCd></NewAddressListResponse>`;

describe("우체국 우편번호", () => {
  it("정상 응답 해석", () => {
    const r = parsePost(OK);
    expect(r.ok).toBe(true);
    expect(r.total).toBe(2);
    expect(r.items[0]).toEqual({ zipcode: "06236", road: "서울특별시 강남구 테헤란로 152 (역삼동, 강남파이낸스센터)", jibun: "서울특별시 강남구 역삼동 737 강남파이낸스센터" });
  });
  it("키 오류·결과 없음", () => {
    expect(parsePost(`<OpenAPI_ServiceResponse><cmmMsgHeader><errMsg>SERVICE ERROR</errMsg><returnAuthMsg>SERVICE_KEY_IS_NOT_REGISTERED_ERROR</returnAuthMsg><returnReasonCode>30</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>`))
      .toMatchObject({ ok: false, msg: "우편번호 API 키가 아직 승인되지 않았어요" });
    expect(parsePost(`<NewAddressListResponse><cmmMsgHeader><successYN>N</successYN><returnCode>-99</returnCode><errMsg>검색결과가 없습니다.</errMsg></cmmMsgHeader></NewAddressListResponse>`))
      .toEqual({ ok: true, items: [], total: 0 });
  });
  it("번지 없이 검색하면 짧은 안내", () => {
    expect(parsePost(`<NewAddressListResponse><cmmMsgHeader><successYN>N</successYN><returnCode>-1</returnCode><errMsg>검색할 동명과 번지를 입력하십시오! * 검색(입력)방법: 세종로 81-3</errMsg></cmmMsgHeader></NewAddressListResponse>`).msg).toContain("번지나 건물번호");
  });
  it("검색 구분 고르기", () => {
    expect(searchType("06236")).toBe("post");
    expect(searchType("테헤란로 152")).toBe("road");
    expect(searchType("역삼동 737")).toBe("dong");
    expect(searchType("역삼동")).toBe("dong");
  });
  it("검색어 정리·키 없음", async () => {
    expect(cleanKeyword("  테헤란로  152 <b> ")).toBe("테헤란로 152 b");
    expect((await searchPost("테헤란로", 1, "")).msg).toContain("준비 중");
    expect((await searchPost("a", 1, "k")).msg).toContain("두 글자");
  });
});
