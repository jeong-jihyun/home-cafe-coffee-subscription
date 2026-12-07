"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "홈", d: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/beans", label: "원두 탐색", d: "M12 3c4 0 7 4 7 9s-3 9-7 9-7-4-7-9 3-9 7-9zM9 5c3 3 3 11 6 14" },
  { href: "/taste", label: "취향", d: "M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4" },
  { href: "/subscription", label: "구독", d: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5" },
  { href: "/my", label: "마이", d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6" },
];

export default function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar" aria-label="주요 메뉴">
      <Link href="/" className="side-logo">BEANLY</Link>
      {TABS.map((t) => {
        const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className="tab" aria-current={on ? "page" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round"><path d={t.d} /></svg>
            {t.label}
          </Link>
        );
      })}
      {/* PC 위쪽 메뉴에서만 보이는 바로가기 */}
      <Link href="/origins" className="tab desk-only" aria-current={path.startsWith("/origins") ? "page" : undefined}>산지 탐험</Link>
      <Link href="/guide" className="tab desk-only" aria-current={path.startsWith("/guide") ? "page" : undefined}>추출 가이드</Link>
    </nav>
  );
}
