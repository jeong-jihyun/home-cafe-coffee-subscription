import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { searchPost } from "@/lib/postcode";

// 로그인한 사람만 주소를 검색할 수 있다(승인키 남용 방지).
export async function GET(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ ok: false, items: [], total: 0, msg: "로그인이 필요해요" }, { status: 401 });
  const u = new URL(req.url);
  const page = Math.max(1, Math.min(50, Number(u.searchParams.get("page")) || 1));
  return NextResponse.json(await searchPost(u.searchParams.get("q") ?? "", page));
}
