import type { Metadata, Viewport } from "next";
import "./globals.css";
import TabBar from "@/components/TabBar";
import ProfileSync from "@/components/ProfileSync";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "BEANLY · 홈카페 원두 정기배송",
  description: "취향에 맞는 원두를 추천받고 정기배송 구독을 관리하세요.",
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
