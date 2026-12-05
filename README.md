# itsmenina 🌼

A calm, dandelion-themed online shop for the fans of the Nina stories.
Customers browse jewellery, clothes and treasures, then tap **Order on WhatsApp**,
which opens a chat with the product, size, colour and price already written.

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
- **Settings** → set your WhatsApp number (country code, no `+`, e.g. `94771234567`), TikTok link, texts.
- **Categories** → rename, reorder, add cover photos.
- **Products** → **+ Add product**, add photos, price, sizes, colours. Tick *Featured* to show it on the home page.

Put your shop link in your TikTok bio and you're live 🌼

---

## What's in the admin page
- **Overview**: order taps and new leads this week, latest activity.
- **Products**: add / edit / delete, multiple photos, reorder photos, sale price, sizes, colours, sold out, hide, featured, brand collab.
- **Categories**: for girls, boys or everyone; order and cover photos.
- **Leads**: newsletter signups, contact messages, brand collab requests. Mark as contacted/done, download CSV.
- **WhatsApp orders**: every tap on "Order on WhatsApp", with the most wanted products.
- **Settings**: WhatsApp number, announcement bar, headline, hero photo, story text, social links.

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
