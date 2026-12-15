"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { DandelionMark } from "@/components/Dandelion";
import type { Banner, Category, Coupon, InfoPage, Lead, Order, OrderClick, Product, Settings } from "@/lib/types";
import { normaliseProduct, emptySlipTrash, emptyFileTrash } from "@/lib/store";
import { SuggestionsTab, type Suggestion } from "./SuggestionsTab";
import { BannersTab } from "./BannersTab";
import { PagesTab } from "./PagesTab";
import { Btn, Card, Field, inputCls } from "./ui";
import { ProductsTab } from "./ProductsTab";
import { CategoriesTab } from "./CategoriesTab";
import { LeadsTab } from "./LeadsTab";
import { OrdersTab } from "./OrdersTab";
import { SettingsTab } from "./SettingsTab";
import { DashboardTab } from "./DashboardTab";
import { CouponsTab } from "./CouponsTab";
import { GiftBoxTab } from "./GiftBoxTab";
import { CustomersTab } from "./CustomersTab";
import { VisitorsTab } from "./VisitorsTab";
import { ADMIN_DEVICE_KEY } from "@/lib/analytics";
import { AdminsTab, type AdminRow } from "./AdminsTab";
import type { Profile } from "@/lib/auth";

const TABS = [
  ["home", "Overview"],
  ["visitors", "Visitors"],
  ["orders", "Orders"],
  ["products", "Products"],
  ["gifts", "Gift boxes"],
  ["coupons", "Coupons"],
  ["categories", "Categories"],
  ["banners", "Banners"],
  ["customers", "Customers"],
  ["suggestions", "Suggestions"],
  ["leads", "Leads"],
  ["pages", "Info pages"],
  ["admins", "Admins"],
  ["settings", "Settings"],
] as const;
export type TabKey = (typeof TABS)[number][0];

export type AdminData = {
  products: Product[];
  categories: Category[];
  leads: Lead[];
  clicks: OrderClick[];
  orders: Order[];
  banners: Banner[];
  pages: InfoPage[];
  coupons: Coupon[];
  couponsReady: boolean;
  sizeGuideReady: boolean;
  colorImagesReady: boolean;
  /** Gift labels and tags on products (19 SQL). */
  labelsReady: boolean;
  customers: Profile[];
  customersReady: boolean;
  admins: AdminRow[];
  adminsManageReady: boolean;
  settings: Settings | null;
  suggestions: Suggestion[];
  suggestionsReady: boolean;
};

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) return;
    supabase.rpc("is_admin").then(({ data }) => setIsAdmin(!!data));
  }, [session]);

  if (!supabase) return <NotConnected />;
  if (checking) return <Center><DandelionMark stem={false} className="h-16 w-16 animate-pulse text-olive" /></Center>;
  if (!session) return <Login />;
  if (isAdmin === false)
    return (
      <Center>
        <Card className="max-w-md text-center">
          <p className="font-serif text-2xl text-bark">You&apos;re logged in, but not an admin yet</p>
          <p className="mt-2 text-sm text-moss/70">
            Add <b>{session.user.email}</b> to the <code>admins</code> table in Supabase (see the setup guide, step 4), then refresh.
          </p>
          <Btn className="mt-5" variant="ghost" onClick={() => supabase!.auth.signOut()}>Log out</Btn>
        </Card>
      </Center>
    );
  if (isAdmin === null) return <Center><DandelionMark stem={false} className="h-16 w-16 animate-pulse text-olive" /></Center>;
  return <Dashboard email={session.user.email ?? ""} />;
}

function Dashboard({ email }: { email: string }) {
  const [tab, setTab] = useState<TabKey>("home");
  const [data, setData] = useState<AdminData>({ products: [], categories: [], leads: [], clicks: [], orders: [], banners: [], pages: [], coupons: [], couponsReady: true, sizeGuideReady: true, colorImagesReady: true, labelsReady: true, customers: [], customersReady: true, admins: [], adminsManageReady: true, settings: null, suggestions: [], suggestionsReady: true });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const sb = supabase!;
    const [p, c, l, o, s, ord, b, pg, cp, sg, ci, cu, ad, sugg, lb] = await Promise.all([
      sb.from("products").select("*").order("sort_order").order("created_at", { ascending: false }),
      sb.from("categories").select("*").order("sort_order"),
      sb.from("leads").select("*").order("created_at", { ascending: false }).limit(1000),
      sb.from("order_clicks").select("*").order("created_at", { ascending: false }).limit(1000),
      sb.from("settings").select("*").eq("id", 1).maybeSingle(),
      sb.from("orders").select("*").order("created_at", { ascending: false }).limit(1000),
      sb.from("banners").select("*").order("sort_order"),
      sb.from("pages").select("slug,title,body").order("title"),
      sb.from("coupons").select("*").order("created_at", { ascending: false }),
      sb.from("products").select("size_guide").limit(1),
      sb.from("products").select("color_images").limit(1),
      sb.from("profiles").select("*").order("created_at", { ascending: false }).limit(5000),
      sb.from("admins").select("*"),
      sb.from("suggestions").select("*").order("created_at", { ascending: false }).limit(500),
      sb.from("products").select("tags").limit(1),
    ]);
    setData({
      products: ((p.data ?? []) as Product[]).map(normaliseProduct),
      categories: (c.data ?? []) as Category[],
      leads: (l.data ?? []) as Lead[],
      clicks: (o.data ?? []) as OrderClick[],
      settings: (s.data ?? null) as Settings | null,
      orders: ((ord.data ?? []) as Order[]).map((x) => ({
        ...x,
        subtotal: Number(x.subtotal),
        delivery_fee: Number(x.delivery_fee),
        discount: Number(x.discount ?? 0),
        coupon_id: x.coupon_id ?? null,
        coupons: Array.isArray(x.coupons) ? x.coupons : x.coupon_id ? [{ id: x.coupon_id, code: x.discount_code ?? "", discount: Number(x.discount ?? 0) }] : [],
        total: Number(x.total),
      })),
      coupons: ((cp.data ?? []) as Coupon[]).map((x) => ({ ...x, value: Number(x.value), min_order: Number(x.min_order), max_discount: x.max_discount == null ? null : Number(x.max_discount) })),
      couponsReady: !cp.error,
      sizeGuideReady: !sg.error,
      colorImagesReady: !ci.error,
      labelsReady: !lb.error,
      customers: (cu.data ?? []) as Profile[],
      customersReady: !cu.error,
      admins: ((ad.data ?? []) as AdminRow[]).sort((x, y) => (x.added_at ?? "").localeCompare(y.added_at ?? "")),
      adminsManageReady: !!ad.data?.length && "added_at" in ad.data[0],
      banners: (b.data ?? []) as Banner[],
      pages: (pg.data ?? []) as InfoPage[],
      suggestions: (sugg.data ?? []) as Suggestion[],
      suggestionsReady: !sugg.error,
    });
    setLoading(false);
    // Remove payment slip files that are due for deletion (privacy clean-up).
    emptySlipTrash().catch(() => {});
    emptyFileTrash().catch(() => {});
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // Never count this device's own shop visits in the visitor numbers.
    try { localStorage.setItem(ADMIN_DEVICE_KEY, "1"); } catch { /* ignore */ }
  }, [load]);

  const newLeads = data.leads.filter((l) => l.status === "new").length;
  const newSuggestions = data.suggestions.filter((x) => x.status === "new").length;
  const newOrders = data.orders.filter((o) => o.status === "new").length;

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-20 pt-4 sm:px-6">
      <header className="flex items-center justify-between gap-3 py-3">
        <Link href="/" className="flex items-center gap-1.5 text-moss">
          <DandelionMark stem={false} className="h-9 w-9 text-olive" />
          <span className="font-serif text-2xl font-semibold">Admin</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-moss/60 sm:inline">{email}</span>
          <Link href="/" target="_blank" className="rounded-full px-3 py-2 text-sm text-moss hover:bg-white">View shop ↗</Link>
          <Btn variant="ghost" onClick={() => supabase!.auth.signOut()}>Log out</Btn>
        </div>
      </header>

      <nav className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {TABS.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${tab === k ? "bg-gold text-cream" : "bg-white text-moss ring-1 ring-linen"}`}
          >
            {label}
            {k === "leads" && newLeads > 0 && (
              <span className="ml-1.5 rounded-full bg-gold px-1.5 py-0.5 text-[10px] text-white">{newLeads}</span>
            )}
            {k === "suggestions" && newSuggestions > 0 && (
              <span className="ml-1.5 rounded-full bg-honey px-1.5 py-0.5 text-[10px] text-bark">{newSuggestions}</span>
            )}
            {k === "orders" && newOrders > 0 && (
              <span className="ml-1.5 rounded-full bg-[#25D366] px-1.5 py-0.5 text-[10px] text-white">{newOrders}</span>
            )}
          </button>
        ))}
      </nav>

      {loading ? (
        <div className="grid h-60 place-items-center"><DandelionMark stem={false} className="h-14 w-14 animate-pulse text-olive" /></div>
      ) : (
        <>
          {tab === "home" && <DashboardTab data={data} go={setTab} />}
          {tab === "visitors" && <VisitorsTab data={data} />}
          {tab === "products" && <ProductsTab data={data} reload={load} />}
          {tab === "categories" && <CategoriesTab data={data} reload={load} />}
          {tab === "customers" && <CustomersTab data={data} reload={load} />}
          {tab === "admins" && <AdminsTab data={data} reload={load} me={email} />}
          {tab === "leads" && <LeadsTab data={data} reload={load} />}
          {tab === "suggestions" && <SuggestionsTab data={data} reload={load} />}
          {tab === "orders" && (
            <OrdersTab
              data={data}
              reload={load}
              patchOrder={(id, patch) => setData((d) => ({ ...d, orders: d.orders.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))}
            />
          )}
          {tab === "settings" && <SettingsTab data={data} reload={load} />}
          {tab === "banners" && <BannersTab data={data} reload={load} />}
          {tab === "pages" && <PagesTab data={data} reload={load} />}
          {tab === "coupons" && <CouponsTab data={data} reload={load} />}
          {tab === "gifts" && <GiftBoxTab data={data} reload={load} />}
        </>
      )}
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [msg, setMsg] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    if (mode === "login") {
      const { error } = await supabase!.auth.signInWithPassword({ email, password });
      if (error) setErr(error.message);
    } else {
      const { error, data } = await supabase!.auth.signUp({ email, password });
      if (error) setErr(error.message);
      else if (!data.session) setMsg("Check your email to confirm your account, then log in here.");
    }
    setBusy(false);
  };

  return (
    <Center>
      <Card className="w-full max-w-sm p-7">
        <DandelionMark stem={false} className="mx-auto h-14 w-14 text-olive" />
        <h1 className="mt-2 text-center font-serif text-3xl text-bark">{mode === "login" ? "Welcome back" : "Create admin account"}</h1>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Email"><input className={inputCls} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password"><input className={inputCls} type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          {err && <p className="text-sm text-[#a6483f]">{err}</p>}
          {msg && <p className="text-sm text-olive">{msg}</p>}
          <Btn className="w-full py-3" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Sign up"}</Btn>
        </form>
        <button onClick={() => setMode(mode === "login" ? "signup" : "login")} className="mt-4 w-full text-center text-xs text-moss/60 hover:text-gold">
          {mode === "login" ? "First time? Create your admin account" : "Already have an account? Log in"}
        </button>
      </Card>
    </Center>
  );
}

function NotConnected() {
  return (
    <Center>
      <Card className="max-w-lg p-8">
        <DandelionMark stem={false} className="h-14 w-14 text-olive" />
        <h1 className="mt-2 font-serif text-3xl text-bark">Almost there 🌼</h1>
        <p className="mt-2 text-sm text-moss/75">
          The shop is showing sample products because the database isn&apos;t connected yet. Follow the setup guide to create a free Supabase project, then add
          <code className="mx-1 rounded bg-paper px-1">NEXT_PUBLIC_SUPABASE_URL</code> and
          <code className="mx-1 rounded bg-paper px-1">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>
          in Vercel. After that, this page becomes your admin panel.
        </p>
        <Link href="/" className="mt-5 inline-block text-sm font-semibold text-gold">← Back to the shop</Link>
      </Card>
    </Center>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-[100vh] place-items-center px-4">{children}</div>;
}
