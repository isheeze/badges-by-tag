# Badges by Tag

A Shopify app that shows product badges (Sale, New, Bestseller, and custom designs) on the storefront. Merchants map product tags to badge designs in the admin, and a theme app extension draws the badges with Liquid, so shoppers never call the app's server.

- **Admin app:** React Router + Shopify App Bridge, hosted on Render (free plan).
- **Database:** Postgres on Supabase (free plan), used only for Shopify sessions.
- **Badge data:** one JSON shop metafield, `badges_by_tag.mappings`.
- **Storefront:** theme app extension in `extensions/theme-app-extension`.

## How it fits together

```
Merchant ──> Admin app (Render) ──> Shopify Admin API ──> shop metafield badges_by_tag.mappings
                                                                   │
Shopper ──> Online store theme ──> Product Badges app block (Liquid) ┘  (no call to the app server)
```

## Project layout

| Path | What it holds |
|---|---|
| `app/routes/` | Admin pages (`app.*`), webhooks, `/healthz`, image upload |
| `app/components/badges/` | Badge editor UI and its state hook |
| `app/lib/` | Business logic with unit tests (`*.test.js`) |
| `extensions/theme-app-extension/blocks/` | The Product Badges app block |
| `extensions/theme-app-extension/snippets/` | `bbt-badges` (which badges match) and `bbt-badge` (draws one badge) |
| `test/` | Liquid rendering tests and shared fixtures |
| `docs/` | Launch and Built for Shopify checklists |

## Local development

Requirements: Node 20.19+ (or 22.12+), the [Shopify CLI](https://shopify.dev/docs/apps/tools/cli), a Partner account and a development store.

```shell
npm install
cp .env.example .env      # fill in DATABASE_URL and DIRECT_URL
npx prisma migrate deploy
npm run dev               # shopify app dev: tunnel, env vars and the extension preview
```

Press `P` in the CLI to open the app in your development store.

## Environment variables

| Name | Purpose |
|---|---|
| `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET` | App credentials (the CLI supplies these in development) |
| `SHOPIFY_APP_URL` | Public URL of the deployed app |
| `SCOPES` | Must match `shopify.app.toml`: `read_themes,write_files` |
| `DATABASE_URL`, `DIRECT_URL` | Supabase pooler URLs (see `.env.example`) |
| `BILLING_ENABLED` | `1` to charge through Shopify Billing |
| `BILLING_TEST_MODE` | `1` to create test charges only |
| `FREE_BADGE_LIMIT` | Badges allowed on the Free plan (default 3) |
| `SUPPORT_EMAIL`, `PRIVACY_POLICY_URL`, `TERMS_URL`, `SHOPIFY_APP_LISTING_URL` | Links shown on the Support page |

## Quality checks

Run these before opening a pull request. CI runs the same steps and blocks merging if any fail.

```shell
npm run lint
npm run typecheck
npm run test:coverage   # unit + Liquid tests; fails if app/lib coverage drops below 80%
npm run build
npm run theme-check     # Shopify Theme Check on the app extension
```

The Liquid tests in `test/liquid/` render the real app block with [LiquidJS](https://liquidjs.com) and compare the HTML against saved snapshots. If you change storefront output on purpose, review the diff and update snapshots with `npx vitest run -u`.

## Deploying

1. **Backend:** merge to `main`. Render builds the Dockerfile and runs `npm run docker-start`, which applies Prisma migrations and starts the server. Check `https://<app-url>/healthz` returns `{"ok":true}`.
2. **Extension and app config:** run `npm run deploy` (`shopify app deploy`) to release a new app version. This also applies changes to `shopify.app.toml`, such as scopes.
3. If you changed `scopes`, also update `SCOPES` on Render. Existing stores are asked to approve the new permission the next time they open the app.

To roll back: in Render, roll back to the previous deploy. In the Dev Dashboard, release the previous app version.

## Keeping the free tier awake

Render's free plan sleeps after 15 idle minutes, and waking takes about a minute. The `Keep app awake` workflow in `.github/workflows/keepalive.yml` calls `/healthz` every 5 minutes, which keeps the server and the Supabase project active. One always-on service fits in Render's 750 free hours a month. GitHub pauses scheduled workflows after 60 days without commits, so re-enable it in the Actions tab if it stops.

## Logs

Uncaught loader, action and render errors are written to Render's logs as one JSON line each, with the shop, route and a short stack (`app/lib/log.server.js`).
