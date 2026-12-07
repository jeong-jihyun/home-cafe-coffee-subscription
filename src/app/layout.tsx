import type { Metadata, Viewport } from "next";
import "./globals.css";
import TabBar from "@/components/TabBar";
import ProfileSync from "@/components/ProfileSync";
import { currentUser } from "@/lib/session";

const DESC = "취향 진단으로 나에게 맞는 원두를 추천받고, 세계 26개 산지 원두와 추출 가이드를 둘러보고, 원두 정기배송 구독을 관리하세요.";
export const metadata: Metadata = {
  metadataBase: new URL("https://beanly-homecafe.vercel.app"),
  title: { default: "BEANLY · 홈카페 원두 정기배송", template: "%s · BEANLY" },
  description: DESC,
  keywords: ["원두 구독", "원두 정기배송", "홈카페", "스페셜티 커피", "핸드드립", "커피 취향 테스트"],
  openGraph: { type: "website", locale: "ko_KR", siteName: "BEANLY", title: "BEANLY · 홈카페 원두 정기배송", description: DESC, images: [{ url: "/images/hero-home.jpg" }] },
  twitter: { card: "summary_large_image", title: "BEANLY · 홈카페 원두 정기배송", description: DESC, images: ["/images/hero-home.jpg"] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#F5F0E8" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="ko">
      <body>
        <div className="app">{children}</div>
        <TabBar />
        <ProfileSync uid={user?.id ?? null} />
      </body>
    </html>
  );
}
