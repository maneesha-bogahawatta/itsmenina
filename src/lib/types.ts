import type { GiftDelivery } from "./giftDelivery";

export type Audience = "girls" | "boys" | "kids" | "everyone";

export type Settings = {
  store_name: string;
  tagline: string | null;
  whatsapp_number: string | null;
  currency: string | null;
  hero_title: string | null;
  hero_subtitle: string | null;
  hero_image_url: string | null;
  announcement: string | null;
  tiktok_url: string | null;
  instagram_url: string | null;
  about_text: string | null;
  messenger_url: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  address: string | null;
  opening_hours: string | null;
  delivery_fee: number | null;
  free_delivery_over: number | null;
  popup_enabled: boolean | null;
  popup_title: string | null;
  popup_text: string | null;
  discount_code: string | null;
  auth_google?: boolean | null;
  auth_facebook?: boolean | null;
  google_client_id?: string | null;
  privacy_version?: string | null;
  /** Payments (08 SQL). Undefined until that update is installed. */
  cod_enabled?: boolean;
  bank_enabled?: boolean;
  bank_name?: string | null;
  bank_branch?: string | null;
  bank_account_name?: string | null;
  bank_account_no?: string | null;
  /** Order emails (12 SQL). Undefined until that update is installed. */
  order_alerts?: boolean;
  /** Email customers when an admin changes the order status (16 SQL). */
  status_emails?: boolean;
  /** Days needed to pack a gift before it can be delivered (20 SQL). */
  gift_lead_days?: number | null;
};

export type Banner = {
  id: string;
  title: string | null;
  subtitle: string | null;
  image_url: string | null;
  link_url: string | null;
  button_text: string | null;
  sort_order: number;
  active: boolean;
};

export type InfoPage = { slug: string; title: string; body: string };

export type CartItem = {
  key: string;
  product_id: string;
  qty: number;
  size?: string;
  color?: string;
  /** Set when the item is part of a gift box (the box's id). */
  gift?: string;
};

export type OrderStatus = "new" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";

export type OrderLine = { product_id: string; name: string; sku: string | null; price: number; qty: number; size?: string | null; color?: string | null };

export type PaymentMethod = "cod" | "bank";
export type PaymentStatus = "unpaid" | "checking" | "paid" | "problem";

export type Order = {
  id: string;
  order_no: string;
  customer_name: string;
  phone: string;
  /** Order emails (12 SQL). */
  email?: string | null;
  admin_emailed_at?: string | null;
  address: string | null;
  city: string | null;
  notes: string | null;
  items: OrderLine[];
  subtotal: number;
  delivery_fee: number;
  discount: number;
  discount_code: string | null;
  coupon_id: string | null;
  /** Every code used on the order (14 SQL). */
  coupons?: { id: string; code: string; discount: number }[];
  user_id?: string | null;
  payment_method?: PaymentMethod;
  payment_status?: PaymentStatus;
  payment_slip?: string | null;
  paid_at?: string | null;
  total: number;
  status: OrderStatus;
  admin_note: string | null;
  /** The customer's confirmation email: when it went out, or why it failed (16 SQL). */
  customer_emailed_at?: string | null;
  customer_email_error?: string | null;
  /** Gift delivery details: receiver, day, special request (20 SQL). */
  gift_delivery?: GiftDelivery | null;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  audience: Audience;
  parent_id: string | null;
  description: string | null;
  image_url: string | null;
  sort_order: number;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compare_at_price: number | null;
  category_id: string | null;
  images: string[];
  sizes: string[];
  colors: string[];
  in_stock: boolean;
  featured: boolean;
  is_published: boolean;
  collab_brand: string | null;
  sku: string | null;
  stock_qty: number | null;
  details: string | null;
  is_new: boolean;
  best_seller: boolean;
  sort_order: number;
  /** Page slug of the size guide to show. null/"" = no guide. undefined = column not added yet. */
  size_guide?: string | null;
  /** Photos linked to each colour. undefined = column not added yet. */
  color_images?: Record<string, string[]> | null;
  /** Gift labels and tags (19 SQL). Empty = worked out from the category. undefined = columns not added yet. */
  gift_for?: string[] | null;
  occasions?: string[] | null;
  tags?: string[] | null;
  created_at?: string;
};

export type Lead = {
  id: string;
  kind: "newsletter" | "contact" | "collab";
  name: string | null;
  email: string | null;
  phone: string | null;
  message: string | null;
  page: string | null;
  status: "new" | "contacted" | "done";
  created_at: string;
};

export type OrderClick = {
  id: string;
  product_id: string | null;
  product_name: string | null;
  price: number | null;
  options: string | null;
  page: string | null;
  created_at: string;
};

export type Coupon = {
  id: string;
  code: string;
  kind: "percent" | "fixed";
  value: number;
  max_discount: number | null;
  min_order: number;
  starts_at: string | null;
  expires_at: string | null;
  usage_limit: number | null;
  per_customer_limit: number;
  used_count: number;
  active: boolean;
  note: string | null;
  /** 14 SQL. undefined = update not installed yet. */
  first_order_only?: boolean;
  combinable?: boolean;
  created_at: string;
};
