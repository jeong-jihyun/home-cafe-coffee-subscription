"use client";
import { useEffect } from "react";
import { syncProfile } from "@/app/actions";
import { loadProfile, saveProfile } from "@/lib/profile";

// 로그인하면: 이 기기에 진단 결과가 있으면 계정에 올리고, 없으면 계정 것을 내려받는다.
export default function ProfileSync({ uid }: { uid: number | null }) {
  useEffect(() => {
    if (!uid) return;
    const key = `beanly.synced.${uid}`;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch {}
    syncProfile(loadProfile()).then((p) => { if (p && !loadProfile()) saveProfile(p); });
  }, [uid]);
  return null;
}
