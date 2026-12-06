import { demoBeans, todayKST } from "@/lib/demo";
import { iso } from "@/lib/engine";
import BeanExplorer from "./BeanExplorer";

export const dynamic = "force-dynamic";

export default function BeansPage() {
  const today = todayKST();
  return <BeanExplorer beans={demoBeans(today)} today={iso(today)} />;
}
