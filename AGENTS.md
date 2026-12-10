# Social Vault — project instructions

Social Vault is a digital-asset marketplace (Facebook Business Managers, aged profiles, ad accounts, pages) sold against a USD wallet balance. Stack: **Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4, Zustand, Radix UI, sonner**. Data currently comes from a mock service layer; Supabase is planned later.

> **Read `docs/PROJECT_CONTEXT.md` before making product or design decisions.** It contains the approved direction, completed work, remaining redesign tasks, roadmap, file map, and known issues.

## Non-negotiable order

1. **Buyer site** — redesign and polish (in progress)
2. **Admin panel** — not started
3. **Supabase** — not started

Do not start the admin panel or Supabase integration until the owner approves the buyer-site redesign. Auth is intentionally deferred to the Supabase phase.

## Commands

```bash
npm install          # repo also ships bun.lock; bun install is fine too
npm run dev          # local dev
npx tsc --noEmit     # typecheck
npm run build        # production build
npm start -- -p 3000 # serve the build
```

Always run `npx tsc --noEmit` and `npm run build` before reporting work as done. There is no test script; `lib/marketplace-logic.test.ts` only type-checks.

## Approved design rules

- **Dark is the hero/default theme; light must be fully supported.** Default state is dark.
- **Indigo is the only brand accent.** All colors come from tokens in `app/globals.css`.
- **One accent per view:** indigo = actions/links, green = success/stock/money, orange = discounts/warnings, everything else neutral.
- Goal: professional, premium, clean, **low clutter**. One primary action per section; demote extra actions to quiet text links.
- **Navigation must look like navigation** (list rows / sheet). Segmented button controls are only for 2–4 mutually exclusive options (filters, theme, auth mode), never for 10+ destinations.
- Mobile menus use the **right-side sheet** (`components/ui/sheet.tsx`), not slide-down accordions or 2-column button grids.
- Trust copy facts: instant delivery; replacement only for **critical issues** handled via support; a Telegram admin + update channel **exists but must NOT appear in the UI yet**.
- i18n: English keys are the source of truth. Add new keys to the `en` dictionary only; `zh`/`vi`/`zb` spread `...en` so they fall back automatically.

## Code conventions

- `app/**/page.tsx` are mostly thin route wrappers; view logic lives in `components/`.
- `services/marketplace-service.ts` is the mock data layer and the future Supabase swap point. Do not call a database directly from components.
- Entity types: `types/index.ts`.
- Seed data: `data/seed/catalog.json`, loaded by `data/mock-data.ts`. Other datasets are intentionally empty.
- Zustand store: `store/use-vault-store.ts`, persist key `social-vault-buyer-store-v2`, default theme `dark`.
- Use `sv-*` tokens and utilities (`sv-card`, `sv-card-interactive`, `sv-section`, `sv-eyebrow`, `sv-shell`, `sv-divider`, `sv-hairline`, shadow/radius tokens) instead of raw hex values.
- Reuse/extend `components/ui/` primitives rather than duplicating them.

## Git / branches

- `main` is the live branch, pushed to `github.com/Billal070/Social-Vault-`.
- Earlier redesign work used `redesign/preview`. For new redesign batches, use a preview branch and get owner approval before merging, unless the owner explicitly says to work on `main`.
- Never commit `.env*`, tokens, credentials, or `node_modules`.
- `package-lock.json` is intentionally untracked (repo uses `bun.lock`); do not commit it unless asked.
- `tsconfig.tsbuildinfo` is a generated artifact; do not commit its churn.

## Known issues

- **Auth is intentionally disabled** (AI Studio placeholder: "Account authentication is temporarily unavailable"). Do not fix or enable it in this phase; real auth arrives with Supabase.
- Catalog/product/cart/checkout/wallet/orders/dashboard-inner pages still use the **old AI Studio layout**; they inherit the new colors only. See the remaining-work list in `docs/PROJECT_CONTEXT.md`.
- All UI copy is English. The owner communicates in Bengali/Banglish; matching that style in replies is fine.

## Definition of done for UI work

- `tsc` clean, production build passes.
- 0 console errors, no horizontal overflow.
- Checked at mobile (~375–430), tablet (~768), and desktop (1024/1440), in **both dark and light**.
- Lighthouse on `/` stays at **100 Accessibility / 100 Best Practices / 100 SEO**.
- Report changed files and verification results.
