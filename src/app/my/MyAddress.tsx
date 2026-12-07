"use client";
import { useState, useTransition } from "react";
import type { Address } from "@/lib/store";
import AddressFields, { EMPTY_ADDRESS } from "@/components/AddressFields";
import { saveAddress } from "@/app/actions";

export default function MyAddress({ initial }: { initial: Address | null }) {
  const [a, setA] = useState<Address>(initial ?? EMPTY_ADDRESS);
  const [consent, setConsent] = useState(!!initial);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="card">
      <AddressFields value={a} onChange={setA} consent={consent} onConsent={initial ? undefined : setConsent} />
      <button className="btn btn-primary btn-block" style={{ marginTop: 12 }} disabled={pending}
        onClick={() => start(async () => setMsg((await saveAddress(a, consent)).msg))}>배송지 저장</button>
      {msg && <p role="status" className="caption" style={{ marginTop: 8 }}>{msg}</p>}
    </div>
  );
}
