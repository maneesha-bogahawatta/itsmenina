/** Shape of analytics_report() from supabase/updates/15_visitor_insights.sql */
export type ProductRow = {
  product_id: string;
  views: number;
  viewers: number;
  visits: number;
  carts: number;
  favs: number;
  orders: number;
  qty: number;
  revenue: number;
};

export type Report = {
  from: string;
  days: number;
  funnel: { visits: number; product: number; cart: number; checkout: number; ordered: number; revenue: number; abandoned: number };
  engagement: { visits: number; visitors: number; pages_per_visit: number; one_page: number; avg_minutes: number; searched: number };
  new_returning: { kind: "new" | "returning"; visitors: number; visits: number; carts: number; orders: number; revenue: number }[];
  by_source: { source: string; visitors: number; visits: number; product: number; carts: number; orders: number; revenue: number }[];
  by_device: { device: string; visits: number; carts: number; orders: number }[];
  landing: { path: string; visits: number; left_at_once: number; orders: number }[];
  hours: { dow: number; hour: number; visits: number; orders: number }[];
  searches: {
    total: number;
    people: number;
    none: number;
    top: { term: string; searches: number; people: number; results: number | null; clicks: number; last_at: string }[];
    zero: { term: string; searches: number; people: number; last_at: string }[];
    clicked: { term: string; product_id: string; clicks: number }[];
  };
  categories: { slug: string; views: number; people: number }[];
  products: ProductRow[];
  products_sold: ProductRow[];
  abandoned_products: { product_id: string; visits: number }[];
  orders_total: { orders: number; revenue: number; linked: number };
  visitors: VisitorRow[];
  recent: { created_at: string; path: string; source: string; device: string; signed_in: boolean; code: string | null }[];
  loyal: { code: string; visits: number; views: number; last_at: string; orders: number; name: string | null }[];
};

export type VisitorRow = {
  code: string;
  first_seen: string;
  last_at: string;
  visits: number;
  views: number;
  source: string;
  device: string;
  is_new: boolean;
  carted: boolean;
  orders: number;
  name: string | null;
};

export type FoundVisitor = { code: string; first_seen: string; last_seen: string; first_source: string | null; visits: number; name: string | null };

export type Step = {
  at: string;
  kind: "view" | "search" | "search_click" | "category" | "add_to_cart" | "favourite" | "order";
  path: string | null;
  term: string | null;
  results: number | null;
  product_id: string | null;
  qty: number | null;
  order_no: string | null;
  category: string | null;
};

export type VisitorDetail = {
  code: string;
  first_seen: string;
  last_seen: string;
  first_source: string | null;
  account: { name: string | null; email: string | null; phone: string | null; since: string } | null;
  orders: { order_no: string; customer_name: string; total: number; status: string; created_at: string; from_this_browser: boolean }[];
  totals: { visits: number; views: number; products: number; devices: string[] };
  searches: { term: string; times: number; results: number | null }[];
  top_products: { slug: string; views: number }[];
  visits: {
    session_id: string;
    started: string;
    ended: string;
    source: string;
    device: string;
    referrer: string | null;
    campaign: string | null;
    steps: Step[];
  }[];
};
