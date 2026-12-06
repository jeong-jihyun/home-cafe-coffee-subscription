import { demoBeans, todayKST } from "@/lib/demo";
import { iso } from "@/lib/engine";
import Result from "./Result";

export const dynamic = "force-dynamic";

export default function Page() {
  const today = todayKST();
  return <Result beans={demoBeans(today)} today={iso(today)} />;
}
