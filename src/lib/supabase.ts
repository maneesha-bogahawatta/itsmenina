import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** null when Supabase is not configured yet — the site then runs in demo mode. */
export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key) : null;

export const isDemo = !supabase;

export const IMAGE_BUCKET = "product-images";
