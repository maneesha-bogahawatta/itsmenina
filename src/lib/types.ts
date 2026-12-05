export type Audience = "girls" | "boys" | "everyone";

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
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  audience: Audience;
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
  sort_order: number;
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
