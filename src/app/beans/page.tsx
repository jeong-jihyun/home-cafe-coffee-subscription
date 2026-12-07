import { todayKST } from "@/lib/demo";
import { getBeans } from "@/lib/beans";
import { iso } from "@/lib/engine";
import BeanExplorer from "./BeanExplorer";

export const dynamic = "force-dynamic";

export default async function BeansPage() {
  const today = todayKST();
  return <BeanExplorer beans={await getBeans()} today={iso(today)} />;
}
