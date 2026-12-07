// 신선도 표시는 한 줄로 짧게(자세한 설명은 title·상세 화면에)
import { shortFresh } from "@/lib/engine";
export { shortFresh };
export default function FreshnessBadge({ label }: { label: string }) {
  const kind = label.startsWith("마시기") ? "good" : label.includes("주의") ? "warn" : label.startsWith("가스") ? "gas" : "bad";
  const icon = { good: "●", warn: "▲", gas: "◐", bad: "✕" }[kind];
  return <span className={`badge ${kind}`} title={label}><span aria-hidden="true">{icon}</span>{shortFresh(label)}</span>;
}
