import Link from "next/link";
import { currentUser } from "@/lib/session";
import { getAddress, getProfile } from "@/lib/store";
import { logout } from "@/app/actions";
import MyAddress from "./MyAddress";

export const dynamic = "force-dynamic";
const PROVIDER = { google: "구글", kakao: "카카오", naver: "네이버" } as Record<string, string>;

export default async function MyPage() {
  const user = await currentUser();
  if (!user) {
    return (
      <main>
        <header className="topbar"><h1 className="h1">마이</h1></header>
        <section className="section" style={{ marginTop: 0 }}>
          <div className="card empty"><p className="h2">로그인이 필요해요</p><Link className="btn btn-primary" href="/login?next=/my">로그인</Link></div>
        </section>
      </main>
    );
  }
  const [addr, profile] = await Promise.all([getAddress(user.id), getProfile(user.id)]);
  return (
    <main>
      <header className="topbar"><h1 className="h1">마이</h1></header>
      <section className="section" style={{ marginTop: 0 }}>
        <div className="card">
          <p className="h2">{user.name}님 {user.admin && <span className="chip">운영자</span>}</p>
          <p className="caption">{PROVIDER[user.provider] ?? ""} 계정으로 로그인 {user.email ? `· ${user.email}` : ""}</p>
        </div>
      </section>
      <section className="section">
        <div className="section-head"><h2 className="h2">내 취향</h2><Link className="caption" href="/taste">다시 진단 ›</Link></div>
        <div className="card">{profile ? `산미 ${profile.acidity} · 바디 ${profile.body} · 쓴맛 ${profile.bitter} · ${profile.method} · ${profile.cycle}마다 ${profile.grams}g` : "아직 취향 진단을 하지 않았어요."}</div>
      </section>
      <section className="section">
        <h2 className="h2" style={{ marginBottom: 12 }}>배송지</h2>
        <MyAddress initial={addr} />
      </section>
      <section className="section">
        <form action={logout}><button className="btn btn-ghost btn-block">로그아웃</button></form>
        <p className="caption" style={{ marginTop: 12 }}>커피 평가·운영자 화면은 5단계에서 추가돼요.</p>
      </section>
    </main>
  );
}
