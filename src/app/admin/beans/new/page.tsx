import Link from "next/link";
import { requireAdmin } from "../../guard";
import { todayKST } from "@/lib/demo";
import { iso } from "@/lib/engine";
import BeanForm from "../BeanForm";

export const dynamic = "force-dynamic";

export default async function NewBean() {
  await requireAdmin("/admin/beans/new");
  return (
    <main className="narrow">
      <header className="topbar"><Link href="/admin">‹ 운영자</Link><span className="h2">원두 등록</span><span /></header>
      <section className="section" style={{ marginTop: 0 }}>
        <BeanForm isNew initial={{ id: "", name: "", origin: "", region: "", process: "", roaster: "BEANLY 로스터리", notes: [], desc: "", roasted: iso(todayKST()),
          acidity: 3, body: 3, bitter: 3, methods: ["핸드드립"], stock_g: 1000, price_per_200g: 12000, decaf: false, active: true }} />
      </section>
    </main>
  );
}
