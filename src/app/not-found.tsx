import Link from "next/link";

export default function NotFound() {
  return (
    <main className="narrow">
      <section className="section" style={{ marginTop: 48 }}>
        <div className="card empty">
          <p className="h1">페이지를 찾을 수 없어요</p>
          <p className="caption">주소가 바뀌었거나, 지금은 판매하지 않는 원두일 수 있어요.</p>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <Link className="btn btn-primary" href="/">홈으로</Link>
            <Link className="btn btn-ghost" href="/beans">원두 둘러보기</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
