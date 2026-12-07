export default function Privacy() {
  return (
    <main className="narrow">
      <section className="section prose">
        <h1 className="h1">개인정보 수집·이용 안내</h1>
        <h2 className="h2">수집하는 항목과 목적</h2>
        <ul>
          <li>로그인: 소셜 계정 고유번호, 이름(닉네임), 이메일(제공된 경우), 프로필 사진 — 회원 식별</li>
          <li>배송지: 받는 분 이름, 휴대폰 번호, 주소 — 원두 정기배송</li>
          <li>취향·구독 정보: 맛 선호, 추출 방식, 구독 구성과 변경 이력 — 추천과 구독 관리</li>
        </ul>
        <h2 className="h2">보관 기간</h2>
        <p>마이 화면의 &lsquo;회원 탈퇴&rsquo;로 언제든 탈퇴할 수 있고, 탈퇴하면 위 정보를 바로 삭제합니다. 다만 결제·배송이 연동된 뒤에는 관련 법령이 정한 기간 동안 보관할 수 있습니다.</p>
        <h2 className="h2">제3자 제공</h2>
        <p>현재 결제·택배사와 연동하지 않아 제3자에게 제공하지 않습니다. 연동하게 되면 미리 알리고 다시 동의를 받습니다.</p>
        <h2 className="h2">동의를 거부할 권리</h2>
        <p>배송지 수집에 동의하지 않을 수 있으며, 이 경우 구독 신청이 제한됩니다.</p>
        <p className="caption">문의: mujuk73@gmail.com · 시행일 2026-12-07</p>
      </section>
    </main>
  );
}
