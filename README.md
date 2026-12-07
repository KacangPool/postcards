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
The app is a diary. Write your email on the **Name** line and your password on the **Code** line, then turn the lock: the book opens.

- **Opening spread:** tap the pot stamp (left page) for Recipes, or the flower stamp (right page) for Postcards. The page turns that way. **Close the diary** (red ribbon) signs out; every other page has a red **close** flag too, which turns back to the first page and closes it there.
- **Postcards:** each card is a journal entry. The **red seal** writes a new one; "+ someone new…" in the *To* list adds a person. Tap an entry to edit it, add the arrival date and mom's photo, or **Tear out** (delete) it.
  - Groups: *still travelling* (day count), *waiting to be posted*, *lost on the way?* (sent > 60 days, no arrival).
  - *Safely home* shows one journal entry per person whose photo is a pile of their arrived cards (up to 3 high), the four most recent people first. Tap it to see everything sent to that person.
  - The coloured **name tabs** sticking out of the book's right edge open the list of everyone you've written to; pick a name to see their postcards and their own average.
- **Recipes:** an open diary on the kitchen counter. The left page is the stove: the big pot (Main dishes) and the oil pan (Appetizers) on the hot plates (four plates on a computer, two on the phone). The right page is a table seen from above: a messy dessert corner (bowl with a whisk, stand mixer) for Desserts and a drinks corner (big jar, drinks dispenser, cups) for Drinks. Each leads to its own kitchen table.
  - On a table, the **red seal** adds a recipe there. Open one: the recipe book lies in the middle and its ingredients around it. Tap an ingredient to highlight it in the recipe table, or tap a row in the table to see the ingredient.
  - One-time: run `schema-recipes.sql` in the Supabase SQL Editor (same way as `schema.sql`).
  - Each part can say what it's **cooked in** (kuali, periuk, oven…) and **how** (rebus, goreng, tumis…), a **get ready** list (preheat the oven, heat the oil; shown as full-width rows above the table), and a **preparation** list: each ingredient with how to cut it (dadu, hiris, cincang, blend…), shown on a cutting board above the table. Pick from the suggestions or type your own.
  - A recipe has one or more **parts** (Nasi Ayam: chicken, rice, soup, chili sauce, ginger sauce, veggies). Each part is a list of **steps**: what you do plus the ingredients you add (amount optional). Steps without ingredients at the start ("Preheat oven") appear above the table.
- **Getting around:** see-through page flags stick out of the page's edge, reading across (on a phone all down the right edge, with the postcards' **Names** note at the top and the name tabs at the bottom; on a wide screen the postcards' flags move to the left edge): **back** goes to where you came from, **home** to the first page, then the other section, and inside a recipe table the other tables. On the postcards' right edge a **Names** note sits on top of the name tabs. Lower down, wooden clips do something with the page: **search** (names in Postcards; every recipe from the stove, one table from inside it; names and ingredients both match), **print** on a recipe (or "Save as PDF"), and the **manual**. Tap the sword bookmark in the middle of the first page ("The blade shall guide you") to lean in and read the manual engraved on its blade; **back to the page** (or tapping beside the blade) leans back out. Rule of thumb: anything stuck to the book does something; things lying around it are decoration.
- **Turning pages:** every page is the first page's length, or two, three... of them: extra paper taped on below (you see the crease and the tape). The page you leave starts folding back up one length at a time right away while the next page loads, rests a moment, settles in place, then turns over to the new page underneath; the new page's own animations wait until it is uncovered. Jumping between the recipes and the postcards riffles through a stack of pages, because they're at opposite ends of the diary. Each kind of dish (main, appetizer, dessert, drinks) is a spiral notepad of its own, bound at the top: going to another one puts this notepad aside and slides the other in; inside one, pages flip up over the spiral, and going back brings the page before down again. When the next page has another shape (the two-page kitchen to the one-page postcards), the old book stays until its page has turned, then gives way to the new one.
- **Play with it:** tilt the phone (or move the mouse) and the stickers, cookware and desk things shift like they're lying on the page. Drag stickers and desk things anywhere; this phone remembers where you put them. Push the top postcard of a pile sideways and it springs back. Drag the closed diary on the sign-in screen to turn it round and see its back. Steam rises from the pot, the pan and the mug, and flour puffs up when the kitchen opens.
- **Sound:** pages rustle when they turn, the lock clicks, the seal thumps, the pot boils (Main dishes), the pan sizzles (Appetizers), the whisk beats (Desserts) and the dispenser pours (Drinks). The small **brass speaker** bottom-left turns sound off or on; the phone remembers your choice. Sounds start after your first tap (browsers require that).
- Phone settings "Remove animations" gives a calm version without page turns or moving drawings.

## Backup
Supabase dashboard → **Table Editor** → `postcards` → **Export to CSV**. Photos: **Storage → photos**.

## Tests
`node --test` (date, stats and ingredient-drawing logic in `logic.js`).
