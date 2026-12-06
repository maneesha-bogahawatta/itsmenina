"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  wants_updates: boolean;
  policy_version?: string | null;
  created_at?: string;
  updated_at?: string;
};

type Auth = {
  /** false until the first session check finishes */
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  /** false when the accounts update (04_customer_accounts.sql) has not been run yet */
  accountsReady: boolean;
  /** true after opening a password-reset link */
  recovering: boolean;
  setRecovering: (v: boolean) => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!supabase);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [accountsReady, setAccountsReady] = useState(true);
  const [recovering, setRecovering] = useState(false);

  const loadProfile = useCallback(async (u: User | null) => {
    if (!supabase || !u) return setProfile(null);
    const { data, error } = await supabase.from("profiles").select("*").eq("id", u.id).maybeSingle();
    if (error) {
      setAccountsReady(false);
      setProfile(null);
      return;
    }
    setAccountsReady(true);
    if (data) return setProfile(data as Profile);
    // Older login without a profile row yet: make one.
    const name = (u.user_metadata?.full_name ?? u.user_metadata?.name ?? null) as string | null;
    const { data: made } = await supabase.from("profiles").insert({ id: u.id, email: u.email, full_name: name }).select().maybeSingle();
    setProfile((made as Profile) ?? null);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      await loadProfile(u);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      const u = session?.user ?? null;
      setUser(u);
      // Don't await inside the auth callback (Supabase recommendation).
      setTimeout(() => loadProfile(u), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const value = useMemo<Auth>(
    () => ({
      ready,
      user,
      profile,
      accountsReady,
      recovering,
      setRecovering,
      refreshProfile: () => loadProfile(user),
      signOut: async () => {
        await supabase?.auth.signOut();
        setUser(null);
        setProfile(null);
      },
    }),
    [ready, user, profile, accountsReady, recovering, loadProfile],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be inside AuthProvider");
  return v;
}

/** Only allow redirects back into this site. */
export function safeNext(raw: string | null | undefined) {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : null;
}

export function firstName(p: Profile | null, u: User | null) {
  const n = p?.full_name?.trim() || (u?.user_metadata?.full_name as string | undefined) || u?.email?.split("@")[0] || "";
  return n.split(/\s+/)[0];
}
