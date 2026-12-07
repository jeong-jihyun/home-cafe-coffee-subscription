import "server-only";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";

/** 운영자(ADMIN_EMAIL)만 통과. 로그인 전이면 로그인으로, 다른 사람이면 404. */
export async function requireAdmin(next: string) {
  const u = await currentUser();
  if (!u) redirect(`/login?next=${next}`);
  if (!u.admin) notFound();
  return u;
}
