# itsmenina 🌼

A calm, dandelion-themed online shop for the fans of the Nina stories.
Customers browse jewellery, clothes and treasures, fill a **shopping bag**, and check out
on **WhatsApp**: the whole order, their delivery details and an order number (like `NN-1024`)
are written for them. The order is also saved in your admin page, and customers can follow it
on the **Track order** page.

**Everything runs on free plans:**

| Part | Service | What it does |
|------|---------|--------------|
| Website | Next.js on **Vercel** (free) | The shop your customers see |
| Database | **Supabase** (free) | Products, categories, leads, order taps |
| Photos | Supabase Storage (1 GB free) | Product photos (auto-shrunk on upload) |
| Admin login | Supabase Auth | Only you can open `/admin` |

Until Supabase is connected the site shows sample products, so you can preview it straight away.

---

## Setup (about 20 minutes, no coding)

### 1. Create the database (Supabase)
1. Go to <https://supabase.com>, sign up free, and click **New project**. Name it `itsmenina`, pick a strong database password (save it somewhere), and choose the region closest to you (e.g. *Mumbai* or *Singapore*).
2. When it is ready, open **SQL Editor → New query**.
3. Open the file [`supabase/schema.sql`](supabase/schema.sql) from this project, copy **all** of it, paste it in, and press **Run**. You should see "Success".

### 2. Copy your two keys
In Supabase click **Connect** (top of the page) or **Project Settings → API Keys** and copy:
- **Project URL** (looks like `https://abcd.supabase.co`)
- **Publishable key** (starts with `sb_publishable_`; older projects call it the *anon public* key)

### 3. Put the website online (Vercel)
1. Go to <https://vercel.com>, click **Sign up → Continue with GitHub**.
2. Click **Add New → Project**, find the `itsmenina` repository and click **Import**.
3. Open **Environment Variables** and add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = your Publishable key
4. Click **Deploy**. In about a minute you get a link like `itsmenina.vercel.app` 🎉

### 4. Make yourself the admin
1. Open `your-link.vercel.app/admin`, click **First time? Create your admin account**, and sign up with your email and a password. Confirm the email Supabase sends you.
2. Back in Supabase → **SQL Editor**, run this (with your email):
   ```sql
   insert into public.admins (email) values ('you@example.com');
   ```
3. Refresh `/admin` and you're in.
4. *(Recommended)* In Supabase → **Authentication → Sign In / Providers**, turn **off** "Allow new users to sign up", so nobody else can create accounts.

### 5. Fill in your shop
In `/admin`:
- **Settings** → set your WhatsApp number (country code, no `+`, e.g. `94771234567`), delivery fee, contact details, TikTok link.
- **Categories** → rename, reorder, add cover photos.
- **Products** → **+ Add product**, add photos, price, sizes, colours. Tick *New arrival* / *Best seller* to show it on the home page rows.
- **Banners** → add 2–3 wide photos for the sliding home banner.

Put your shop link in your TikTok bio and you're live 🌼

---

## What customers get
- Sliding home banners, New arrivals / Best sellers with For her · For him · Kids tabs, a row per department, brand collabs, promise strip
- Mega menu with categories and sub-categories, live search suggestions
- Shop filters: department, category tree, price slider, size, colour, in stock, on offer, sorting (phones get a slide-up filter drawer)
- Product page: photo gallery with zoom, stock ("Only 3 left"), product code, size guide popup, details table, "You may also like", "Recently viewed"
- Quick add to bag from any product card, favourites, share
- Bag drawer with free-delivery progress bar → checkout → WhatsApp, plus "Order just this on WhatsApp"
- Track order, Offers, New arrivals, Size guide, Delivery & returns, FAQ, Privacy, Terms pages
- "Get 10% off" signup popup (turn it off in Settings)

## What's in the admin page
- **Overview**: orders and order value this week, new leads, latest activity.
- **Orders**: every bag checkout with its order number, items, address and notes. Move it through New → Confirmed → Packed → Shipped → Delivered (customers see this on Track order). Private notes, one-tap WhatsApp to the customer, CSV download.
- **Banners**: the sliding photos at the top of the home page.
- **Info pages**: edit the Size guide, Delivery & returns, FAQ, Privacy and Terms text.
- **Products**: add / edit / delete, multiple photos, reorder photos, sale price, sizes, colours, details, product code, stock left, new arrival, best seller, sold out, hide, brand collab.
- **Categories**: main and sub-categories, for girls, boys, kids or everyone; order and cover photos.
- **Leads**: newsletter signups, contact messages, brand collab requests. Mark as contacted/done, download CSV.
- **Settings**: WhatsApp number, delivery fee and free-delivery amount, announcement bar, signup popup and discount code, contact details and opening hours, social links (TikTok, Instagram, Messenger), story text.

## Custom domain (later)
Buy a domain (e.g. `itsmenina.com`, about $10/year), then in Vercel → Project → **Settings → Domains** add it and follow the two DNS steps shown.

## Growing later
- More products / visitors: free plans cover thousands of visitors a month. Supabase free projects pause after 7 days with no visits, so the shop being visited keeps it awake.
- Online payments, delivery tracking, or a real cart can be added later on the same stack.

## For developers
```bash
cp .env.example .env.local   # fill in your keys (optional, demo mode works without)
npm install
npm run dev                  # http://localhost:3000
```
Stack: Next.js 16 (App Router), Tailwind CSS 4, Supabase JS. Data is read in the browser with the public key; Row Level Security in `supabase/schema.sql` makes everything except reading the catalog and submitting leads admin-only.
