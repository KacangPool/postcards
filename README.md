# Postcards

Track postcards sent home: who, when written/sent/arrived, photos, days in transit.
Runs on phone and PC as an installed web app. Data and photos live in your private Supabase project (free tier); the app itself is hosted free on GitHub Pages.

## One-time setup (~15 min)

### 1. Supabase (database + photos)
1. Sign up at https://supabase.com and create a **New project**. Region: **Central EU (Frankfurt)**. Save the database password somewhere safe.
2. Left menu **SQL Editor** → **New query** → paste everything from `schema.sql` → **Run**. It should say "Success".
3. **Authentication → Users → Add user → Create new user**: your email + a password, tick **Auto Confirm User**.
4. **Authentication → Sign In / Providers**: turn **off** "Allow new users to sign up". Now only you can ever log in.
5. **Project Settings → API Keys** (or **Data API**): copy the **Project URL** and the **anon / publishable** key into `config.js`.

### 2. GitHub (hosting + keep-alive)
1. Sign up at https://github.com and create a **new public repository** called `postcards` (public is required for free Pages; no data is in the repo, only the app).
2. **Add file → Upload files** and drag in everything from this folder, including the `.github` folder (skip `.claude` and `.impeccable`, they're only for local tooling). Commit.
3. **Settings → Pages**: Source **Deploy from a branch**, branch **main**, folder **/ (root)**. After a minute the app is at `https://<your-username>.github.io/postcards/`.
4. **Actions** tab → **keep-alive** → **Run workflow** once, and check it turns green. From then on it runs every 3 days so Supabase never pauses.

### 3. Install
- **S24:** open the URL in Chrome → ⋮ menu → **Add to home screen → Install**.
- **PC:** open the URL in Chrome or Edge → click the install icon at the right of the address bar.

## Using it
- **+** adds a postcard. "+ New person…" in the *To* list adds a recipient.
- Tap a postcard to edit it, add the arrival date and your mom's photo, or delete it.
- The *Everyone* menu filters to one person (their timeline + their own average).
- Groups: *On the way* (day count), *Written, not sent yet*, *Lost?* (sent > 60 days, no arrival), *Arrived*.

## Recipes (v2)
One-time: run `schema-recipes.sql` in the Supabase SQL Editor (same way as `schema.sql`).

- **Recipes** tab → Main / Dessert / Drinks / Appetizer → **+** adds a recipe in that category.
- A recipe has one or more **parts** (Nasi Ayam: chicken, rice, soup, chili sauce, ginger sauce, veggies). A simple dish has one part.
- Each part is a list of **steps**: what you do + the ingredients you add in that step (amount optional).
  Steps without ingredients at the start ("Preheat oven") appear above the table.
- The recipe page shows the dish tree (dish → parts) and, per part, a table in the style of the tabular brownie recipe.

## Backup
Supabase dashboard → **Table Editor** → `postcards` → **Export to CSV**. Photos: **Storage → photos**.

## Tests
`node --test` (date and stats logic in `logic.js`).
