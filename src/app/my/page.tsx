import Link from "next/link";
import { currentUser } from "@/lib/session";
import { getAddress, getProfile } from "@/lib/store";
import { getBeans, myRatings } from "@/lib/beans";
import { logout } from "@/app/actions";
import MyAddress from "./MyAddress";
import Withdraw from "./Withdraw";
import MyCard from "./MyCard";
import { getPaymentMethod } from "@/lib/billing";

export const dynamic = "force-dynamic";
const PROVIDER = { google: "구글", kakao: "카카오", naver: "네이버" } as Record<string, string>;

export default async function MyPage() {
  const user = await currentUser();
  if (!user) {
    return (
      <main>
        <header className="page-banner banner-my"><h1 className="h1">마이</h1><p className="page-sub">로그인하면 취향·평가·배송지를 어느 기기에서나 이어서 볼 수 있어요</p></header>
        <section className="section" style={{ marginTop: 0 }}>
          <div className="card empty"><p className="h2">로그인이 필요해요</p><Link className="btn btn-primary" href="/login?next=/my">로그인</Link></div>
        </section>
      </main>
    );
  }
  const [addr, profile, ratings, beans, pay] = await Promise.all([getAddress(user.id), getProfile(user.id), myRatings(user.id), getBeans({ all: true }), getPaymentMethod(user.id)]);
  const beanName = Object.fromEntries(beans.map((b) => [b.id, b.name]));
  return (
    <main>
      <header className="page-banner banner-my"><h1 className="h1">마이</h1><p className="page-sub">{user.name ? `${user.name}님의 홈카페` : "나의 홈카페"}, 취향과 평가를 한곳에서</p></header>
      <section className="section" style={{ marginTop: 0 }}>
        <div className="card">
          <p className="h2">{user.name}님 {user.admin && <span className="chip">운영자</span>}</p>
          <p className="caption">{PROVIDER[user.provider] ?? ""} 계정으로 로그인 {user.email ? `· ${user.email}` : ""}</p>
          {user.admin && <Link className="btn btn-primary" style={{ marginTop: 12 }} href="/admin">운영자 화면 (원두·재고·로스팅 계획)</Link>}
        </div>
      </section>
      <section className="section" id="pay">
        <div className="section-head"><h2 className="h2">결제 수단</h2><span className="test-badge">테스트 모드</span></div>
        <MyCard label={pay?.label ?? null} />
      </section>
      <section className="section">
        <div className="section-head"><h2 className="h2">내 취향</h2><Link className="caption" href="/taste">다시 진단 ›</Link></div>
        <div className="card">{profile ? `산미 ${profile.acidity} · 바디 ${profile.body} · 쓴맛 ${profile.bitter} · ${profile.method} · ${profile.cycle}마다 ${profile.grams}g` : "아직 취향 진단을 하지 않았어요."}</div>
      </section>
      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>내가 평가한 커피</h2>
        <ul className="card history">
          {ratings.length === 0 ? <li className="caption">원두 상세 화면에서 마셔 본 원두를 평가할 수 있어요.</li> : ratings.map((r) => (
            <li key={r.bean_id}><Link href={`/beans/${r.bean_id}`}>{beanName[r.bean_id] ?? r.bean_id}{r.note && <span className="caption"> · {r.note}</span>}</Link><span style={{ color: "var(--amber-500)" }}>{"★".repeat(r.score)}<span style={{ color: "var(--line-200)" }}>{"★".repeat(5 - r.score)}</span></span></li>
          ))}
        </ul>
      </section>
      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>배송지</h2>
        <MyAddress initial={addr} />
      </section>
      <section className="section">
        <form action={logout}><button className="btn btn-ghost btn-block">로그아웃</button></form>
        <Withdraw />
        
      </section>
    </main>
  );
}
