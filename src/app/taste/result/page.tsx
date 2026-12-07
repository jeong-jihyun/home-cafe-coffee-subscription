import { todayKST } from "@/lib/demo";
import { getBeans } from "@/lib/beans";
import { iso } from "@/lib/engine";
import Result from "./Result";

export const dynamic = "force-dynamic";

export default async function Page() {
  const today = todayKST();
  return <Result beans={await getBeans()} today={iso(today)} />;
}
