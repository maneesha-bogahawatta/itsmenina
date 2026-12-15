# itsmenina online store

Online store for **itsmenina**: jewellery, clothing and accessories for women, men and kids.
Customers fill a **shopping bag** and check out on **WhatsApp** (0704 884 193). The order, their
delivery details and an order number (like `NN-1024`) are written for them. Every order is also saved
in the admin page, and customers can follow it on the **Track order** page.

**Everything runs on free plans:**

| Part | Service | What it does |
|------|---------|--------------|
| Website | Next.js on **Vercel** (free) | The shop your customers see |
| Database | **Supabase** (free) | Products, categories, orders, leads |
| Photos | Supabase Storage (1 GB free) | Product photos (auto-shrunk on upload) |
| Admin login | Supabase Auth | Only you can open `/admin` |

Until Supabase is connected the site shows sample products, so you can preview it straight away.

---

# Setup guide (step by step, about 30 minutes)

You will do three things: **A.** create the database, **B.** put the site online, **C.** make yourself admin.
Optional **D.** shows how to run it on your own computer to watch changes as they are made.

## A. Create the database (Supabase)

1. Go to <https://supabase.com> → **Start your project** → sign up (GitHub sign-in is easiest).
2. If asked, create an **organization** (any name, Free plan).
3. Click **New project**:
   - **Name:** `itsmenina`
   - **Database password:** click *Generate a password* and save it somewhere safe (you rarely need it).
   - **Region:** *South Asia (Mumbai)* or *Southeast Asia (Singapore)*.
   - Click **Create new project** and wait 1–2 minutes until it finishes setting up.
4. In the left sidebar open **SQL Editor** → **New query** (or the **+** button).
5. Open [`supabase/schema.sql`](supabase/schema.sql) on GitHub, click the **Copy raw file** button (two squares icon, top right of the file),
   paste everything into the SQL Editor and click **Run** (bottom right). You should see *Success. No rows returned*.
   This creates every table, the security rules, the order-number system, the photo storage bucket and the starter categories.
   It is safe to run again later.
6. Get your two keys: click **Connect** at the top of the page (or **Project Settings → API Keys**) and copy:
   - **Project URL**, looks like `https://abcdefgh.supabase.co`
   - **Publishable key**, starts with `sb_publishable_` (older projects call it the *anon public* key)

   Keep these two handy for step B. (Never share the *secret* / *service_role* key with anyone; this site does not need it.)

## B. Put the website online (Vercel)

1. Go to <https://vercel.com/signup> → **Continue with GitHub** and sign in as the account that owns the `itsmenina` repository.
2. Click **Add New… → Project**. Find **itsmenina** in the list and click **Import**.
   (If it is not listed, click *Adjust GitHub App Permissions* and give Vercel access to the repository.)
3. Leave the framework as **Next.js**. Open **Environment Variables** and add two:

   | Key | Value |
   |-----|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | your Publishable key |

4. Click **Deploy** and wait about 1–2 minutes. You get a link like `https://itsmenina.vercel.app`. That is your live shop.
5. From now on, every change pushed to GitHub goes live on its own about a minute later.

## C. Make yourself the admin

1. Open `https://YOUR-LINK.vercel.app/admin` → **First time? Create your admin account** → enter your email and a password.
2. Open the confirmation email from Supabase and click the link.
3. Back in Supabase → **SQL Editor** → **New query**, paste this with **your** email and click **Run**:
   ```sql
   insert into public.admins (email) values ('you@example.com');
   ```
4. Go back to `/admin`, sign in, and you are in.
5. Lock the door: Supabase → **Authentication → Sign In / Providers** → turn **off** *Allow new users to sign up* → **Save**.
6. In **/admin → Settings**, check the WhatsApp number (`94704884193`, already filled in), delivery fee, contact details and TikTok link.
7. Add your shop:
   - **Categories:** rename, reorder, add sub-categories and cover photos.
   - **Products → + Add product:** photos, price, sale price, sizes, colours. Tick *New arrival* / *Best seller* to show it on the home page.
   - **Banners:** 2–3 wide photos for the sliding banner on the home page.
8. Put the shop link in your TikTok bio. 🎉

## D. (Optional) Run it on your own computer

Use this to see the site on your laptop and follow progress as changes are made.

1. Install **Node.js 22 LTS** from <https://nodejs.org> (download the LTS installer and click through it).
2. Install **Git** from <https://git-scm.com/downloads> (Mac users can skip; it asks to install the first time you use it).
3. Open **Terminal** (Mac) or **PowerShell** (Windows) and run these one by one:
   ```bash
   git clone https://github.com/maneesha-bogahawatta/itsmenina.git
   cd itsmenina
   npm install
   ```
4. *(Optional, to use your real database)* make a copy of `.env.example` named `.env.local` and paste in your two keys.
   Without it you see the sample products, which is fine for previewing the design.
5. Start it:
   ```bash
   npm run dev
   ```
   Open <http://localhost:3000> in your browser. Press `Ctrl + C` in the terminal to stop it.
6. To get the latest changes later: stop it, run `git pull`, then `npm install` and `npm run dev` again.

## Day-to-day

- **Products, prices, banners, delivery fee, info pages:** change anytime in `/admin`. No code, changes show instantly.
- **Orders:** in **/admin → Orders**, move each one through New → Confirmed → Packed → Shipped → Delivered. Customers see the status on Track order.
- **Design changes or new features:** ask Claude; they are pushed to GitHub and go live by themselves.
- **Supabase free projects pause after 7 days with no visits.** If that happens, open Supabase and click **Restore**. A shop with visitors stays awake.

---


## Coupon codes

**One-time setup:** in Supabase → **SQL Editor** → **New query**, paste all of
[`supabase/updates/01_coupons.sql`](supabase/updates/01_coupons.sql) and press **Run**. (New projects that ran the
latest `schema.sql` already have it.)

Then in **/admin → Coupons**:
- **+ New coupon** → code (or press *Random*), % off or Rs. off, optional maximum discount, minimum order,
  total uses, uses per customer (counted by phone number), start and expiry date/time.
- **Pause / Resume** stops a code without deleting it. **Expire now** ends it immediately. Unused codes can be deleted.
- Each card shows how many times the code was used and on which orders.

How it stays safe:
- Customers can never see the list of codes; they can only check the one code they type.
- The discount is worked out by the database when the order is placed, never by the browser.
- Limits are checked at that moment, with the coupon locked, so a code can never be used more times than allowed,
  even if many people order at the same second.
- Cancelling an order in the admin gives its coupon uses back.

### First-order 10% without an account, and codes that work together
Run [`supabase/updates/14_first_order_and_combine.sql`](supabase/updates/14_first_order_and_combine.sql) once
(after 01, 04, 08 and 12). Then each coupon has two new switches:
- **Can be used with other codes:** a customer can add up to 3 such codes on one order. The discounts are
  **added together**, each worked out on the item total: 10% + 15% on Rs. 10,000 = Rs. 1,000 + Rs. 1,500 = Rs. 2,500 off.
  A code with this switch off can only be used on its own.
- **First order only:** only for people who have never ordered. The phone number and email (and the account,
  if signed in) are checked against earlier orders that weren't cancelled. **Works without an account.**
- Every code **without** *First order only* needs the customer to be **signed in**.
- **Uses per customer** now counts by phone number, email and account together, so changing one of them doesn't
  give the same person another use. Total uses are checked with the code locked, so two orders at the same second
  can't both take the last one. Minimum order and maximum discount still apply to each code.

### Removing the 10% first-order offer
Run [`supabase/updates/18_remove_first_order_offer.sql`](supabase/updates/18_remove_first_order_offer.sql) to take the
10% first-order offer off the site: it hides the homepage strip, removes the code from the members box, My account and
checkout, and switches that one coupon off. Sale prices and other coupons are not touched. Bring it back any time
in Admin (Coupons → Active, Settings → Homepage offer) or with the undo at the bottom of the file.

The code in **Settings → Homepage offer → First-order code** is shown to everyone on the homepage strip and as a
one-tap "First order?" button at checkout. When you run the update, that code is switched to *First order only* +
*Can be used with other codes*. Your other codes keep needing sign-in, as before.

Example for a season sale: **+ New coupon** → `SEASON15`, 15% off, expiry date, turn on *Can be used with other codes*.
- Tip: use codes that are hard to guess for big discounts (the *Random* button does this).

## What customers get
- Sliding home banners, New arrivals / Best sellers with Women · Men · Kids tabs, a row per department, brand collabs, promise strip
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
- **Categories**: main and sub-categories, for women, men, kids or everyone; order and cover photos.
- **Leads**: newsletter signups, contact messages, brand collab requests. Mark as contacted/done, download CSV.
- **Settings**: WhatsApp number, delivery fee and free-delivery amount, announcement bar, signup popup and discount code, contact details and opening hours, social links (TikTok, Instagram, Messenger), story text.

## Custom domain (later)
Buy a domain (e.g. `itsmenina.com`, about $10/year), then in Vercel → Project → **Settings → Domains** add it and follow the two DNS steps shown.

## Growing later
- Free plans cover thousands of visitors a month.
- Online card payments, courier tracking and more can be added later on the same stack.

## For developers
Stack: Next.js 16 (App Router), Tailwind CSS 4, Supabase JS. Data is read in the browser with the public key; Row Level Security in `supabase/schema.sql` makes everything except reading the catalog, placing orders, tracking and submitting leads admin-only.

## Size guides (per product)

Run `supabase/updates/02_size_guides.sql` once in Supabase → SQL Editor. It adds ready-made guides (Men's shirts with standard Sri Lankan sizes, Women's clothing, Rings) and an on/off switch on every product.

- **Turn it on for a product:** Admin → Products → edit → "Show a size guide on this product", then pick the guide (Men's shirts is the default).
- **Add, edit or remove size charts:** Admin → Info pages → Size charts. "＋ Add size chart" makes a new one. Each chart is either a **Table** (type it, or start from a standard chart: men's shirts, men's trousers, women's clothing, kids' clothing, rings) or a **Picture** (upload a photo or image of your own chart; it is shrunk for fast loading and stored in Supabase Storage). "Delete chart" removes the chart, its picture file, and switches it off on any product that used it.

## Photos for each colour (optional)

Run `supabase/updates/03_color_images.sql` once in Supabase → SQL Editor.

Admin → Products → edit a product that has colours → turn on "Show different photos for each colour". For each colour, tap the photos that show it (or press "＋ Add" to upload photos just for that colour). On the shop, picking a colour switches the main photo to that colour, the colour buttons show a small picture, and the cart and checkout show the chosen colour's photo. Photos not linked to any colour show for every colour.

## Gift labels, tags and smarter search

Run [`supabase/updates/19_gift_labels_and_tags.sql`](supabase/updates/19_gift_labels_and_tags.sql) once in Supabase → SQL Editor.
Then every product in **Admin → Products** has:

- **Good gift for:** For her, For him, For a little one, For anyone. Until you tap one, it follows the category (Women → her, Men → him, Kids → little one, Everyone → anyone).
- **Occasions:** Birthday, Anniversary, Thank you, Congrats, Just because. Chocolates, cute gifts and jewellery count for every occasion until you change them.
- **Tags:** extra words people might search for (e.g. sweet, office, chocolate lover). Tags you used before are suggested so spellings stay the same.

Search now understands people and gifts: "gift for men", "something for my wife" or "birthday gift for kids" show the right pieces from every section (men's clothing, chocolates, cute gifts…), best match first, with a shortcut into the gift box builder. Words are matched whole, so "men" no longer finds women's items.
The shop has gift collections you can link from menus, banners or TikTok: `/shop?gift=him`, `/shop?gift=her&occasion=anniversary`. "You may also like" on product pages also uses shared tags and who a gift is for.

## Gift delivery details

Every order with a gift box (and any order where the customer ticks **This order is a gift**) asks at checkout:

- **Who receives it:** straight to them (their name and phone for the rider) or to the buyer.
- **Where it is going:** Colombo area or outside Colombo.
- **When it should arrive:** in the Colombo area, as soon as it's ready or on a chosen day (the earliest day is set in Admin → Gift boxes), plus morning / afternoon / evening. Outside Colombo it goes by courier as soon as it's ready, with no day or time to pick (customers can ask on WhatsApp). The list of Colombo areas shown to customers is `COLOMBO_AREAS` in `src/lib/giftDelivery.ts`.
- **Keep it a surprise:** the rider calls the buyer, not the receiver.
- **Directions** for the rider, and **something special** (flowers, a cake, a name, an exact time…). Special requests are agreed on WhatsApp: after ordering the customer gets a "Send my request on WhatsApp" button with the order number filled in.

This works straight away: the details are written into the order note, the emails and the WhatsApp message.
Run [`supabase/updates/20_gift_delivery.sql`](supabase/updates/20_gift_delivery.sql) once to also get a **🎁 Gift deliveries** list in Admin → Orders (soonest day first, with "Today" / "Tomorrow" badges), a gift box on each order, the delivery day in the order email subject, and the "days to pack" setting in Admin → Gift boxes.

## Customer accounts (email, Google, Facebook)

Browsing and ordering never need an account, and neither does the first-order code. Other coupon codes need the customer to be signed in. Customers can also see their orders, save their details and choose to hear about new stock.

### 1. Turn on accounts (5 minutes)
1. Supabase → **SQL Editor** → New query → paste `supabase/updates/04_customer_accounts.sql` → **Run**.
2. Supabase → **Authentication → URL Configuration**:
   - **Site URL:** `https://itsmenina.vercel.app`
   - **Redirect URLs:** add `https://itsmenina.vercel.app/**` (and `http://localhost:3000/**` if you test on your computer).
3. Supabase → **Authentication → Sign In / Providers → Email** is on by default. "Confirm email" on means new customers must click a link in their email before they can sign in (recommended).
4. Optional: Supabase → **Authentication → Emails** to change the wording of the confirmation and password-reset emails. Supabase's built-in email sender only sends a few emails per hour, so for real customers set up **Custom SMTP** (e.g. Resend, Brevo or your Gmail/Google Workspace) under **Authentication → Emails → SMTP Settings**.

Email sign-in now works at `/account`.

### 2. Google sign-in (about 15 minutes)
1. Go to https://console.cloud.google.com → create a project (e.g. "itsmenina").
2. **APIs & Services → OAuth consent screen** (also called "Google Auth Platform"): choose **External**, app name "itsmenina", your support email, and add `itsmenina.vercel.app` as an authorised domain. Publish the app when asked.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → type **Web application**.
   - **Authorised JavaScript origins:** `https://itsmenina.vercel.app`
   - **Authorised redirect URIs:** `https://jleurjqbkmxwuvetdyoa.supabase.co/auth/v1/callback`
4. Copy the **Client ID** and **Client secret**.
5. Supabase → **Authentication → Sign In / Providers → Google** → turn on, paste both → Save.
6. Admin → **Settings → Customer sign-in** → switch on "Continue with Google" → Save.

### 3. Facebook sign-in (about 20 minutes)
1. Go to https://developers.facebook.com → **My Apps → Create app** → use case **Authenticate and request data from users with Facebook Login** → name "itsmenina".
2. In the app: **Use cases → Facebook Login → Customize → Settings** → **Valid OAuth Redirect URIs:** `https://jleurjqbkmxwuvetdyoa.supabase.co/auth/v1/callback` → Save. Under **Permissions**, make sure **email** is added.
3. **App settings → Basic**: add the **Privacy Policy URL** `https://itsmenina.vercel.app/info/privacy`, **Terms URL** `https://itsmenina.vercel.app/info/terms`, a **User data deletion** instructions URL (you can use the privacy page), an app icon and category. Copy the **App ID** and **App secret**.
4. Switch the app from **Development** to **Live** (top of the page). In Development mode only you and testers can sign in.
5. Supabase → **Authentication → Sign In / Providers → Facebook** → turn on, paste App ID and App secret → Save.
6. Admin → **Settings → Customer sign-in** → switch on "Continue with Facebook" → Save.

Only switch a button on after its provider works, otherwise customers see a button that fails.

### Where things show up
- **Shop:** person icon in the header ("Sign in" / your first name), and "My account" in the menu and footer.
- **Checkout:** anyone can add the first-order code; other codes ask the customer to sign in. Signed-in customers get their details filled in.
- **Admin → Customers:** everyone with an account, who wants new-stock updates, their orders and spend, with a CSV download (e.g. to send a new-arrivals message).

## Visitor numbers (Admin → Visitors)

See how many people visit, what they look at and where they came from (TikTok, Instagram, WhatsApp, Google…).

**Turn it on (once):** Supabase → **SQL Editor** → New query → paste [`supabase/updates/10_analytics.sql`](supabase/updates/10_analytics.sql) → **Run**.
Visits are counted from that moment on. It also updates the privacy policy to version 1.2, so visitors see the privacy notice once more.

- **Anonymous:** each browser gets a random visitor number. No names, emails, phone numbers or IP addresses are stored. Signed-in customers are counted too, only as "signed in: yes".
- **Not counted:** you and other admins (any device that opened `/admin`), and bots or link previews.
- **Kept 13 months**, then deleted automatically.
- **Tip:** in each app use a tagged link, e.g. `https://itsmenina.vercel.app/?utm_source=tiktok` in your TikTok bio and `?utm_source=whatsapp` on WhatsApp. The Visitors tab has copy buttons for these.

### Visitor insights (update 15)

Run [`supabase/updates/15_visitor_insights.sql`](supabase/updates/15_visitor_insights.sql) once (after 10) to turn on the full Visitors page:

- **Summary:** plain-language highlights (busiest time, best source, searches with no results, products people look at but don't buy).
- **When people visit:** a day × hour grid in Sri Lanka time, for visits and for orders.
- **Searches:** every search word, how many products it found, and the ones that found nothing (ideas for new stock).
- **Products:** views, add-to-bag, favourites and orders side by side, with "looked at a lot, rarely ordered" flags.
- **Sales funnel:** visits → looked at a product → added to bag → checkout → ordered, by source, by device and for new vs returning visitors.
- **Find a visitor:** every browser gets a short code like `K7Q2MX`. Search by code, customer name, phone, email or order number to see each visit, page, search and order.

A visitor is linked to a customer only when they sign in or place an order on the website. Searches that look like a phone number or email are never saved.
Deleting an account deletes the visit history linked to it. The update moves the privacy policy to version 1.3, so signed-in customers are asked to agree again in My account.

## Orders on the website + order emails

Customers place their order on the checkout page (cash on delivery or bank deposit). WhatsApp is optional: they can still send the order on WhatsApp after placing it, or use "Order on WhatsApp instead".
On every new order the admins get an email with the full order, and the customer gets a confirmation. From Admin → Orders you can email the customer (with ready-made messages), WhatsApp them or call them.

### Set it up with a free Gmail account (about 10 minutes, no domain needed)

1. **Database:** run `supabase/updates/12_order_emails.sql` in Supabase → SQL Editor → Run.
2. **Gmail:** use a Gmail account for the shop (making a new one like `itsmenina.orders@gmail.com` is best). Emails are sent from this address.
   - Google Account → **Security** → turn on **2-Step Verification**.
   - Then open <https://myaccount.google.com/apppasswords>, type a name like `itsmenina website` and press **Create**. Copy the 16-letter password.
3. **Vercel → Settings → Environment Variables** (Production and Preview), then redeploy:

   | Name | Value |
   |---|---|
   | `GMAIL_USER` | the Gmail address |
   | `GMAIL_APP_PASSWORD` | the 16-letter App password (not your normal Gmail password) |
   | `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys → **Secret key** (starts with `sb_secret_`). Never put this in a `NEXT_PUBLIC_` variable. |
   | `ORDER_EMAIL_NAME` | optional, the sender name customers see (default `itsmenina`) |

4. **Admin → Settings → Contact email:** customer replies go here.
5. **Who gets new-order emails:** the Gmail above and the Contact email always get them. Admins in Admin → Admins get them too (you can switch each one off there).

Gmail can send about 500 emails a day, which is plenty for order emails.

**Later, with your own domain:** you can switch to Resend (resend.com). Verify the domain there, add `RESEND_API_KEY` and `ORDER_EMAIL_FROM` (e.g. `itsmenina <orders@yourdomain.lk>`) in Vercel, and remove `GMAIL_USER` / `GMAIL_APP_PASSWORD`. No code change needed.
