import "server-only";
import { auth, isAdmin } from "@/auth";
import { hasDb } from "./db";

export async function currentUser() {
  if (!hasDb()) return null;
  const s = await auth().catch(() => null);
  const id = Number(s?.user?.id);
  if (!id) return null;
  return { id, name: s!.user!.name ?? "고객", email: s!.user!.email ?? null, image: s!.user!.image ?? null,
    provider: (s as unknown as { provider?: string }).provider ?? "", admin: isAdmin(s!.user!.email) };
}
