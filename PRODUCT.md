# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
One person: a student in Germany who writes a postcard home to family and friends in Malaysia about once a month, and who cooks from a personal recipe notebook. Uses it mostly on an Android phone (Samsung S24, installed as a home-screen app), sometimes on a Windows PC.

## Product Purpose
A private diary that holds two collections:
- **Postcards:** who each card went to, when it was written, sent and received, photos of the front, the written side and the arrival photo mom sends on WhatsApp, and how many days it travelled (about a month Germany to Malaysia).
- **Recipes:** dishes in four categories (Main, Dessert, Drinks, Appetizer). Each dish has parts (Nasi Ayam: chicken, rice, soup, sauces, veggies), steps, and ingredients, written as a tabular recipe (ingredients as rows, actions as merged columns).

Success: adding a postcard or a recipe feels like writing in a personal journal, not filling in a database.

## Positioning
A magical personal diary rather than a tracker: the postcards become journal entries and the recipes live in a kitchen. It is one person's keepsake, never a social or multi-user product.

## Operating Context
- Postcards are written monthly. The arrival date and photo come from mom's photo in a private WhatsApp chat.
- Recipes moved over from a paper notebook.
- Hosted free on GitHub Pages, with data in a private Supabase project (Frankfurt). There is no always-on server.

## Capabilities and Constraints
- Plain HTML, CSS and vanilla JS ES modules with no build step. supabase-js loads from a CDN.
- Email and password sign-in for one user; sign-ups are disabled.
- Row Level Security on every table. Photos sit in a private bucket and are shown through signed URLs.
- Free tier limits apply, so photos are compressed on the device.
- Routes: `#/` (opening spread), `#/postcards`, `#/recipes` (stove), `#/recipes/<category>` (kitchen table), `#/recipe/<id>`.
- Recipe data: `components: [{name, steps: [{action, ingredients: [text]}]}]`. Ingredient amounts are free text and optional.
- Undecided: an AI helper to draft recipes (deferred by the user), and importing WhatsApp history.

## Brand Commitments
These were pinned by the user on 2026-12-05:
- **Overall:** the whole app looks and feels like a magical diary. It uses scrapbook collage (washi tape, clips, stamps, doodles), present but not overcrowded. References are a watercolour illustrated journal and an Italy travel scrapbook spread.
- **Sign-in:** writing a Name and a Code into the diary's nameplate. The lock opens and the book opens.
- **Opening spread:** follows the user's own sketch. Recipes are on the left page and Postcards on the right, each shown as a stamp. Tapping one turns the book towards that side. The Recipes stamp is a steaming pot; the Postcards stamp is a postage stamp.
- **Postcards:** light, free colours. Each saved postcard is a journal entry, laid out asymmetrically with varied patterns so the pages don't repeat.
- **Recipes:**
  - A top-down stove with four hot plates: Main is a big pot, Dessert a baking tray, Drinks a couple of cups, Appetizer an oil pan.
  - Each leads to its own kitchen table, top view, in its own style.
  - The recipe book sits in the middle in the tabular recipe format, with that recipe's ingredients laid out around it, interactive.
- **Motion:** lively but gentle, including the book opening, page turns and small idle animations.
- **Illustrations:** drawn in code, in one hand-inked watercolour style.

## Evidence on Hand
- Real data lives in Supabase and is never in the repository.
- No real photos are in the repo, and none should be invented as if they were real.
- Sample content used for previews must stay out of shipped files.

## Product Principles
- It is a keepsake first: every save should feel like adding to the diary.
- Data entry stays quick on a phone. Charm never hides a save, edit or delete.
- One private user; nothing public, nothing shared.
- It runs free, with no server to babysit.

## Accessibility & Inclusion
- Respect reduced-motion settings; the calm version shows everything without animation.
- Handwritten faces must stay legible for dates, names, ingredients and inputs.
