import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "../../guard";
import { getBean } from "@/lib/beans";
import BeanForm from "../BeanForm";

export const dynamic = "force-dynamic";

export default async function EditBean({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin(`/admin/beans/${id}`);
  const b = await getBean(id);
  if (!b) notFound();
  return (
    <main className="narrow">
      <header className="topbar"><Link href="/admin">‹ 운영자</Link><span className="h2">{b.name}</span><span /></header>
      <section className="section" style={{ marginTop: 0 }}><BeanForm initial={b} isNew={false} /></section>
    </main>
  );
}
