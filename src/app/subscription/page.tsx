import Link from "next/link";
import { currentUser } from "@/lib/session";
import { listSubs } from "@/lib/store";
import { todayKST } from "@/lib/demo";
import { getBeans } from "@/lib/beans";
import { iso } from "@/lib/engine";
import { TYPES, canChange } from "@/lib/subscription";
import { collectionById } from "@/data/collections";
import { STATUS_LABEL, fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SubscriptionPage() {
  const user = await currentUser();
  const today = iso(todayKST());
  if (!user) {
    return (
      <main>
        <header className="topbar"><h1 className="h1">나의 구독</h1></header>
        <section className="section" style={{ marginTop: 0 }}>
          <div className="card empty">
            <p className="h2">로그인하면 구독을 신청하고 관리할 수 있어요</p>
            <p className="caption">구독 할인 10% · 로스팅 후 3일 이내 발송 · 배송 2일 전까지 건너뛰기</p>
            <Link className="btn btn-primary" href="/login?next=/subscription/new">로그인하고 구독 시작</Link>
          </div>
        </section>
      </main>
    );
  }
  const subs = await listSubs(user.id, today);
  const names = Object.fromEntries((await getBeans({ all: true })).map((b) => [b.id, b.name]));
  return (
    <main>
      <header className="topbar"><h1 className="h1">나의 구독</h1>{subs.length > 0 && <Link className="btn btn-primary" href="/subscription/new">+ 새 구독</Link>}</header>
      <section className="section" style={{ marginTop: 0 }}>
        {subs.length === 0 ? (
          <div className="card empty"><p className="h2">아직 구독이 없어요</p><p className="caption">원두 한 가지, 취향 맞춤, 여러 종 묶음 중 골라 시작할 수 있어요.</p><Link className="btn btn-primary" href="/subscription/new">새 구독 만들기</Link></div>
        ) : (
          <ul className="sub-list">
            {subs.map((s) => (
              <li key={s.id}>
                <Link href={`/subscription/${s.id}`} className="card sub-card" data-status={s.status}>
                  <span className="caption">{TYPES[s.type]} · <b className={`st st-${s.status}`}>{STATUS_LABEL[s.status]}</b></span>
                  <p className="h2">{s.type === "curated" ? (collectionById(s.collection) ? collectionById(s.collection)!.title : "취향 맞춤 원두") : s.bean_ids.map((id) => names[id]).join(" + ")}</p>
                  <p className="caption">{s.grams}g · {s.grind} · {s.cycle}마다</p>
                  {s.status === "active" && <p>다음 배송 <strong>{fmtDate(s.next_date)}</strong>{!canChange(s, today) && <span className="caption"> · 이번 회차 변경 마감</span>}</p>}
                  {s.status === "paused" && <p>{s.pause_until ? `${fmtDate(s.pause_until)}에 다시 시작` : "직접 재개할 때까지 쉬는 중"}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
