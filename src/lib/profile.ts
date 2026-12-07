"use client";
import { useEffect, useState } from "react";
import { DEFAULT_PROFILE, Profile } from "./engine";

// 로그인 전에는 이 기기(localStorage)에 저장하고, 4단계 로그인 후 계정으로 옮긴다.
const KEY = "beanly.profile";
export { DEFAULT_PROFILE };

export function loadProfile(): Profile | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; }
}
export function saveProfile(p: Profile) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {}
}
export function useProfile(): { profile: Profile; saved: boolean } {
  const [p, setP] = useState<Profile | null>(null);
  useEffect(() => setP(loadProfile()), []);
  return { profile: p ?? DEFAULT_PROFILE, saved: !!p };
}
