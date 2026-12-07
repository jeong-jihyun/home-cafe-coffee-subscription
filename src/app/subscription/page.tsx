import Link from "next/link";
import BeanImage from "@/components/BeanImage";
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
        <header className="topbar page-head"><h1 className="h1">원두 정기배송</h1><p className="page-sub">볶은 지 사흘 안의 원두를, 내가 정한 주기에 맞춰 집으로</p></header>
        <section className="section sub-landing">
          <BeanImage file="sub-landing.jpg" label="원두 정기배송" className="landing-img" />
          <div className="landing-body">
            <ol className="how">
              <li><span className="how-no">01</span><strong>원두를 고르거나 맡기기</strong><span className="caption">한 가지를 계속, 취향 맞춤으로 매번 다르게, 2~3종 묶음 중 선택</span></li>
              <li><span className="how-no">02</span><strong>주기와 용량 정하기</strong><span className="caption">1~4주마다, 200g~1kg. 소비량 계산기가 알맞은 양을 추천</span></li>
              <li><span className="how-no">03</span><strong>신선하게 받아 보기</strong><span className="caption">로스팅 후 3일 이내 발송, 배송 2일 전까지 건너뛰기·변경</span></li>
            </ol>
            <ul className="benefits">
              <li><strong>10~15%</strong><span className="caption">오래 구독할수록 할인</span></li>
              <li><strong>첫 원두 보장</strong><span className="caption">안 맞으면 다음 회차 무료 교환</span></li>
              <li><strong>언제든 일시정지</strong><span className="caption">해지도 버튼 한 번</span></li>
            </ul>
            <Link className="btn btn-primary btn-block" href="/login?next=/subscription/new">로그인하고 구독 시작</Link>
            <Link className="caption" href="/beans" style={{ textAlign: "center", display: "block", marginTop: 12 }}>먼저 원두 둘러보기 ›</Link>
          </div>
        </section>
      </main>
    );
  }
  const subs = await listSubs(user.id, today);
  const names = Object.fromEntries((await getBeans({ all: true })).map((b) => [b.id, b.name]));
  return (
    <main>
      <header className="page-banner banner-sub"><h1 className="h1">나의 구독</h1><p className="page-sub">볶은 지 사흘 안의 원두가 정한 주기에 맞춰 도착해요 · <Link href="/track">배송 조회 ›</Link></p>{subs.length > 0 && <Link className="btn btn-primary" href="/subscription/new">+ 새 구독</Link>}</header>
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
