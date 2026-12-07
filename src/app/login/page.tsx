import { PROVIDERS } from "@/auth";
import { hasDb } from "@/lib/db";
import { login } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next = "/subscription", error } = await searchParams;
  const ready = hasDb();
  return (
    <main className="narrow">
      <header className="topbar"><span className="logo">BEANLY</span></header>
      <section className="section" style={{ marginTop: 24 }}>
        <h1 className="h1">로그인하고 구독을 관리하세요</h1>
        <p className="caption" style={{ marginTop: 6 }}>취향 진단 결과와 구독이 계정에 저장돼 어느 기기에서나 이어서 볼 수 있어요.</p>
        <div className="login-list">
          {PROVIDERS.map((p) => p.on && ready ? (
            <form key={p.id} action={login.bind(null, p.id, next)}>
              <button className={`btn btn-block login-${p.id}`}>{p.label}로 계속하기</button>
            </form>
          ) : (
            <button key={p.id} className="btn btn-block" disabled>{p.label} 로그인 준비 중</button>
          ))}
        </div>
        {error && <p role="alert" className="caption" style={{ color: "var(--rose-500)", marginTop: 12 }}>로그인하지 못했어요. 다시 시도해 주세요.</p>}
        {!ready && <p className="notice" style={{ margin: "16px 0 0" }}>DB 연결 설정이 끝나면 로그인할 수 있어요.</p>}
      </section>
    </main>
  );
}
