import NextAuth, { type NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Kakao from "next-auth/providers/kakao";
import Naver from "next-auth/providers/naver";
import { hasDb, q } from "@/lib/db";

// 키가 등록된 로그인만 켠다(AUTH_GOOGLE_ID / AUTH_KAKAO_ID / AUTH_NAVER_ID).
export const PROVIDERS = [
  { id: "google", label: "구글", on: !!process.env.AUTH_GOOGLE_ID, p: Google },
  { id: "kakao", label: "카카오", on: !!process.env.AUTH_KAKAO_ID, p: Kakao },
  { id: "naver", label: "네이버", on: !!process.env.AUTH_NAVER_ID, p: Naver },
] as const;

const config: NextAuthConfig = {
  providers: PROVIDERS.filter((x) => x.on).map((x) => x.p),
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && hasDb()) {
        // 카카오는 이메일을 안 줄 수 있어서 (로그인 방식 + 고유번호)로 사람을 구분한다.
        const [u] = await q<{ id: number }>(
          `insert into users (provider, provider_id, name, email, image) values ($1,$2,$3,$4,$5)
           on conflict (provider, provider_id) do update set name = excluded.name, email = coalesce(excluded.email, users.email), image = excluded.image
           returning id`,
          [account.provider, account.providerAccountId, token.name ?? null, token.email ?? (profile?.email as string | undefined) ?? null, token.picture ?? null],
        );
        token.uid = u.id;
        token.provider = account.provider;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = String(token.uid ?? "");
      (session as unknown as { provider?: string }).provider = token.provider as string;
      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(config);

export const isAdmin = (email?: string | null) => !!email && email === process.env.ADMIN_EMAIL;
