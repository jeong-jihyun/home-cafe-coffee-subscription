export default function FreshnessBadge({ label }: { label: string }) {
  const kind = label.startsWith("마시기") ? "good" : label.includes("주의") ? "warn" : label.startsWith("가스") ? "gas" : "bad";
  const icon = { good: "●", warn: "▲", gas: "◐", bad: "✕" }[kind];
  return <span className={`badge ${kind}`}><span aria-hidden="true">{icon}</span>{label}</span>;
}
