# Social Vault — Project Context & Handoff

_Last updated: 2026-12-10 · `main` at `ae89ffc`_

This document is the persistent memory of the project. A fresh OpenCode session on any machine should read this plus `AGENTS.md` before doing any work. No prior chat history is needed.

---

## 1. What the project is

Social Vault is a **digital-asset marketplace** for Facebook-related assets:

- Facebook Business Managers
- Aged / verified profiles
- Ad accounts
- Brand pages

Buyers fund a **USD wallet** (crypto deposits), purchase assets, and receive delivery files. Pricing, stock, delivery files, coupons, deposits, orders, support tickets, reviews, and notifications all exist as mock data today.

**Stack:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zustand (persisted) · Radix UI · sonner · lucide-react · react-hook-form + zod.

**Repo:** `https://github.com/Billal070/Social-Vault-` (branch `main` is live).

---

## 2. Current state (short version)

| Area | Status |
|---|---|
| Buyer site design system, header, footer, home page | **Done** |
| Mobile header navigation (right-side sheet) | **Done** |
| Dashboard mobile navigation (grouped sheet) + Quick Actions cleanup | **Done** |
| Catalog / product / cart / checkout / wallet / orders / dashboard inner pages | **Old layout** — new colors only |
| Auth | **Intentionally disabled**, deferred to Supabase |
| Admin panel | **Not started** |
| Supabase | **Not started** |

The buyer site is mid-redesign. The "shell" (tokens, header, footer, home, product card) is premium; most inner pages still have the original AI Studio layout and need the same treatment.

---

## 3. Approved direction (do not change without the owner)

- **Both themes, dark is the hero/default.**
- **Indigo is the only brand color.** Green = success/stock/money. Orange = discount/warning. Everything else neutral.
- **Professional, premium, clean, low clutter.** One primary action per section; extra actions become quiet text links.
- **Navigation must look like navigation.** Lists/sheets, not grids of buttons. Segmented controls only for 2–4 mutually exclusive options.
- **Mobile menus = right-side sheet** with overlay, blur, scroll lock, Esc/tap-outside close, list rows (icon + label + chevron).
- **Trust facts:** instant delivery; replacement only for **critical issues** via support; **Telegram admin + update channel exist but must NOT be shown in the UI yet**.
- Auth pages are off-limits for now (see §10).
- Owner communicates in Bengali/Banglish; replies can match that tone.

---

## 4. Completed work

### Commit history on `main`

```
ae89ffc  fix(ui): meet AA contrast for primary buttons in dark theme
cfa9b64  feat(ui): grouped sheet navigation for mobile dashboard
28d2b2c  feat(ui): mobile navigation as right-side sheet
1c029a2  feat(ui): redesign tokens, header, and homepage for premium look
89e93a4  feat(data): load FB catalog from reusable JSON seed
20ec2e9  (AI Studio baseline: auth checks + emptied demo data)
```

### 4.1 Design system — `app/globals.css`

- Full light + dark palettes, `color-scheme`, hairline token, shadow scale `--sv-shadow-sm/md/lg`, radius tokens.
- Utilities: `sv-card`, `sv-card-interactive`, `sv-section`, `sv-eyebrow`, `sv-divider`, `sv-shell`.
- Focus rings, themed scrollbar, reduced-motion support.
- Every page consumes `sv-*` tokens, so palette changes propagate globally.

**Brand colors (logo uses these):**

| Use | Light | Dark |
|---|---|---|
| Primary button / logo tile | `#4F52E8` | `#6063EF` (AA-safe; was `#6366F1` @ 4.47:1) |
| Primary text/link on dark | — | `#A5A7FF` |
| Page background | `#F6F7FB` | `#0B0E15` |
| Card surface | `#FFFFFF` | `#151A24` |
| Primary text | `#0E1220` | `#E6E8F1` |
| Muted text | `#545A70` | `#A2A8BA` |

> Do **not** revert dark `--sv-primary-container` to `#6366F1` — white text there fails AA (4.47:1).

### 4.2 Theme handling

- Pre-hydration script in `app/layout.tsx` reads localStorage key `social-vault-buyer-store-v2` and applies the saved theme before paint (no flash). Default = `dark`.
- `components/providers.tsx` → `ThemeSync` keeps the DOM class in sync after mount.

### 4.3 Header — `components/layout/header.tsx`

Reduced from 8 controls to: **logo · search · nav · wallet/sign-in · cart · account**.

- Persistent search visible at ≥768px (fixes the old 1024–1279 gap).
- Nav pills at ≥1024px with active state.
- Wallet chip only when signed in; signed-out shows a single-line "Sign in".
- Language, theme, and notifications live inside the account dropdown.
- Mobile trigger opens `components/layout/mobile-nav.tsx` (right-side sheet with search, nav list, wallet block, account block, sign out).
- Deposit is a small `+` on the wallet chip.

### 4.4 Home page — `app/page.tsx`

- Single-focus hero: eyebrow, headline, one sentence, one primary CTA + quiet "Deposit Funds" text link.
- 3-item trust strip: **Instant Delivery / Verified Listings / Replacement Support**.
- Sections: categories → featured → wallet value band → popular → recently viewed.
- Uses `<ul>/<li>` for the trust strip (not `<dl>` — see §13).

### 4.5 Product card — `components/products/product-card.tsx`

- Restyled to `sv-card` / `sv-card-interactive`.
- Discount uses orange (`text-sv-on-tertiary-container`).
- Cart button `aria-label` is built from the same visible text (`Add to cart: {name}`, `Added to cart: {name}`, `Out of stock: {name}`) to satisfy `label-content-name-mismatch`. Keep visible text and `aria-label` consistent.

### 4.6 Dashboard navigation update

- `components/dashboard/dashboard-shell.tsx`: the old 12-chip horizontal scroller is gone on mobile/tablet.
- New slim bar shows "DASHBOARD" + **"All pages"** button; it opens `components/dashboard/dashboard-mobile-nav.tsx` (a grouped right-side sheet):
  - **Marketplace:** Overview, Orders, Downloads, Wishlist
  - **Money:** Wallet, Transactions
  - **Activity:** Reviews, Notifications, Support Tickets
  - **Account:** Profile, Account Settings, Security & Login
  - Footer: Back to marketplace, Sign out.
- Badges supported (neutral/primary/amber). Active row uses `aria-current="page"`.
- **Desktop sidebar (`lg:`) is unchanged** — do not redesign it without checking at 1024/1440.
- The old "Quick Actions" bar (Browse / Deposit / Downloads / Support outline buttons) was removed; the KPI card's **Crypto Deposit** is the single primary action.

### 4.7 Seed data

- `data/seed/catalog.json` contains 10 Facebook products, 3 coupons, 3 crypto channels, 4 images, recovered from commit `9d96a9d`.
- `data/mock-data.ts` imports the seed, computes category counts via `countInCategory`, and leaves other datasets empty on purpose.
- Dashboard tables being empty is **expected**, not a bug.

### 4.8 Verification achieved

- `npx tsc --noEmit` clean, `npm run build` passes (34 routes).
- **Lighthouse `/` = 100 Accessibility / 100 Best Practices / 100 SEO** (final run on `ae89ffc`, dark theme).
- 0 console errors; no horizontal overflow at 768/1024/1440.
- Mobile sheet verified: right-aligned, 352px, body scroll lock, grouped nav, active state.

---

## 5. Remaining buyer-site redesign (prioritized)

Everything below already gets the new colors; it needs layout/hierarchy/interaction work like the home page. Work through batches and get owner approval before merging to `main`.

### Batch 1 — main buying flow (recommended next)

1. **Catalog / Category / Search** — `components/products/catalog-view.tsx`
   - Clean page header (eyebrow + title + short subtitle), consistent with home.
   - Collapsible filter sidebar on desktop, bottom sheet on mobile (avoid a wall of controls).
   - Sort bar as a select/segmented control, not a row of buttons.
   - Product grid rhythm, empty state, loading skeleton.
2. **Product detail** — `app/product/[slug]/page.tsx`
   - Gallery + right-side buy box (price, stock, quantity, primary Buy action).
   - Delivery/trust block (instant delivery, verified, replacement for critical issues).
   - Variant selector only if needed (2–4 options → segmented).
   - Tabs for description/specs/reviews; related products.
3. **Cart** — `app/cart/page.tsx`
   - Line items, quantity, remove; order summary; one primary checkout CTA.
   - Quiet coupon field; clear empty state.
4. **Checkout** — `app/checkout/page.tsx`
   - Wallet-balance summary, single confirm action, clear success/error states.
   - Avoid duplicate primary buttons.

### Batch 2 — money & orders

5. **Wallet** — `app/wallet/page.tsx`, `app/wallet/deposit/page.tsx`, `app/wallet/deposits/page.tsx`, `app/wallet/transactions/page.tsx`
   - Deposit flow: network/channel select, amount, address + copy, TXID submission, status states.
   - Transaction/deposit history tables with clear status chips.
6. **Orders / Order detail / Downloads** — `app/orders/page.tsx`, `app/orders/[id]/page.tsx`, `app/dashboard/downloads/page.tsx`
   - Status timeline, delivery file card, download state.

### Batch 3 — dashboard inner pages

`app/dashboard/profile`, `settings`, `security`, `support`, `reviews`, `notifications`, `wishlist`, `downloads`, `transactions`, `wallet`, `orders`.

- Shell/nav is done; restyle the content: page headers, cards, forms, tables, empty states.
- Keep the desktop sidebar as is unless the owner asks.

### Batch 4 — low priority

7. Static pages: `about`, `contact`, `faq`, `privacy`, `terms` (content polish only).
8. Auth pages: **do not touch** until Supabase (see §10).
9. Global polish: toast/dialog/dropdown styling, loading skeletons, mobile overflow audit on untouched pages.

---

## 6. Roadmap after the buyer site

### Phase 2 — Admin panel (not started)

Plan: a separate admin area (same Next.js app or route group) using the same `sv-*` tokens, desktop-first.

Expected modules:

- Dashboard (revenue, orders, deposits, pending tickets)
- Products + variants + stock + delivery files
- Orders (status, fulfillment, refunds)
- Deposits (approve/reject, TXID verification)
- Coupons
- Crypto channels / wallet addresses
- Support tickets (thread + status)
- Users / buyers
- Notifications
- Settings + audit log
- Role-based access (admin / support / finance)

### Phase 3 — Supabase

- Replace the implementation behind `services/marketplace-service.ts`; components already call this layer, so keep the interface stable.
- Schema based on `types/index.ts` (products, categories, variants, orders, order items, delivery files, coupons, deposits, channels, transactions, tickets, notifications, reviews, wishlist, profiles, admin users).
- Real auth (email/password) replaces the disabled demo auth; enable the auth forms at that point.
- RLS: buyers see only their own orders/deposits/tickets; admins get role-gated access.
- Realtime for deposit/order status and notifications.
- Keep secrets in `.env.local`; never commit env files.

---

## 7. Key file map

| Path | Purpose |
|---|---|
| `app/globals.css` | All design tokens + utilities. Source of truth for color/radius/shadow. |
| `app/layout.tsx` | Root layout + pre-hydration theme script. |
| `app/page.tsx` | Redesigned home page. Only page using the new layout utilities so far. |
| `components/layout/header.tsx` | Rebuilt header; account menu holds language/theme/notifications. |
| `components/layout/mobile-nav.tsx` | Buyer mobile right-side sheet. |
| `components/layout/footer.tsx` | Polished footer. |
| `components/ui/sheet.tsx` | Reusable right-side sheet primitive (Radix Dialog based). |
| `components/dashboard/dashboard-shell.tsx` | Dashboard layout + desktop sidebar + mobile "All pages" trigger. |
| `components/dashboard/dashboard-mobile-nav.tsx` | Grouped dashboard sheet. |
| `components/products/catalog-view.tsx` | Catalog/category/search listing view — **Batch 1 target**. |
| `components/products/product-card.tsx` | Restyled card; keep aria-label in sync. |
| `components/auth/auth-split-view.tsx` | Auth UI, currently intentionally disabled. |
| `services/marketplace-service.ts` | Mock service layer / future Supabase swap point. |
| `data/mock-data.ts` | Loads seed, computes counts, empty other datasets. |
| `data/seed/catalog.json` | Only product/coupon/channel data in the app. |
| `store/use-vault-store.ts` | Zustand store; persist key `social-vault-buyer-store-v2`; dark default. |
| `types/index.ts` | Entity model for the future DB schema. |
| `lib/i18n.ts` | English dictionary source of truth; other locales fall back. |
| `lib/marketplace-logic.ts` | Pricing/formatting helpers (`formatUsd`, etc.). |
| `lib/marketplace-logic.test.ts` | `node:test` style, type-checks only (no test runner configured). |

---

## 8. Running on a fresh machine

Requirements: Node.js 20+ (LTS recommended), Git, a browser.

```bash
git clone https://github.com/Billal070/Social-Vault-.git
cd Social-Vault-
npm install          # or: bun install
npm run dev          # http://localhost:3000
```

Production check:

```bash
npx tsc --noEmit
npm run build
npm start -- -p 3000
```

Notes:

- Authenticate to GitHub with `gh auth login` or Git Credential Manager. **Never hardcode a token in the remote URL or commit it.** The token used for the very first clone should be revoked.
- The original machine had Git at `D:\Git` and Node at `D:\Nodejs`; a new machine should just use normal installs. Nothing in the repo depends on those paths.
- OpenCode automatically loads `AGENTS.md` from the repo root. `docs/PROJECT_CONTEXT.md` (this file) is the detailed memory.
- The mock store persists to `localStorage`. To reset demo state, clear site data for `localhost`.
- `npm run build` writes `.next/` and `tsconfig.tsbuildinfo`; both are build artifacts.

---

## 9. Verification playbook

For UI changes:

1. `npx tsc --noEmit`
2. `npm run build`
3. Serve and open the page; check console errors (target 0).
4. Check widths: ~375–430 (mobile), 768 (tablet), 1024 and 1440 (desktop). No horizontal overflow.
5. Check **both dark and light**: theme is in the account menu, persisted in localStorage.
6. Take screenshots for the owner.
7. Lighthouse `/` must remain 100/100/100 (Accessibility / Best Practices / SEO). Run it in dark theme too.
8. Report: what changed, files, verification results, branch.

Accessibility gotchas already hit once:

- No `<dt>/<dd>` outside a proper `<dl>`; the trust strip uses `<ul>/<li>`.
- Visible button text must match the accessible name (`aria-label` mismatch fails).
- White on indigo needs ≥4.5:1; dark primary is `#6063EF` for this reason.

---

## 10. Auth status (important)

`components/auth/auth-split-view.tsx` came from AI Studio with all inputs/buttons **disabled** and a notice: "Account authentication is temporarily unavailable."

- This is **not** a redesign bug.
- The owner explicitly said: **do not work on auth now**.
- Real authentication will be implemented in the Supabase phase; then the forms can be enabled.
- Do not "fix" the disabled state before Supabase unless the owner explicitly asks.

---

## 11. Data / mock behavior

- `marketplaceService` returns seeded data with a small artificial delay (~80ms) and is the only data boundary.
- Products: 10 Facebook assets. Coupons: 3. Crypto channels: 3. Images: 4.
- Orders, deposits, transactions, tickets, notifications, reviews, wallet balances start empty/zero — expected.
- `data/seed/catalog.json` is safe to edit for demo content; keep the shape consistent with `types/index.ts`.
- The store persists auth/profile/cart/wishlist/theme in localStorage under `social-vault-buyer-store-v2`.

---

## 12. Working agreement with the owner

- Order is fixed: **buyer site → admin panel → Supabase**.
- Redesign work should be shown on a **preview branch** first; merge to `main` only after approval (unless the owner says otherwise).
- Don't place Telegram links/handles in the UI yet.
- Don't touch auth until the Supabase phase.
- Keep it **clean and uncluttered**; the owner dislikes screens packed with buttons.
- Prefer one strong primary action and quiet secondary links.
- The owner builds a logo, so keep the brand indigo consistent and documented.
- Report clearly in Bengali/Banglish; include verification and the branch/commit.

---

## 13. Next concrete task

Start **Batch 1: Catalog → Product detail → Cart → Checkout**.

1. Create a preview branch (e.g. `redesign/flow`).
2. Restyle `components/products/catalog-view.tsx` first (page header, filters, sort, grid, empty/loading states).
3. Then `app/product/[slug]/page.tsx`, `app/cart/page.tsx`, `app/checkout/page.tsx`.
4. Keep all data/business logic unchanged — this is a visual/UX pass only.
5. Verify and screenshot both themes; ask the owner before merging.

If the owner asks to go straight to the admin panel or Supabase, confirm first — it conflicts with the approved order.
