# Owner steps

Steps only the owner can do (accounts, logins, secrets, DNS). Each one has a wizard under `scripts/wizard/`; run it from the repo root. Agents never handle the secrets these steps produce.

## Done

### Ticket 01 · Convex cloud dev deployment and Workers preview (done 2026-11-24)

Convex project `portafoglio` (dev deployment in eu-west-1) and Worker `portfolio` on the personal Cloudflare account (`account_id` pinned in `wrangler.jsonc`, since the owner has two accounts).

Run `scripts/wizard/preview-deploy.sh`. It:

1. Creates the Convex project `portafoglio` with a cloud dev deployment (`bunx convex dev --once --configure new --project portafoglio --dev-deployment cloud`) and writes `CONVEX_DEPLOYMENT` and `VITE_CONVEX_URL` to `.env.local`.
2. Logs Wrangler in to your Cloudflare account (`bunx wrangler login`).
3. Builds and deploys the Worker `portfolio` to workers.dev (`bun run deploy`) and asks for the preview URL.

Until then, development and CI use the anonymous local Convex backend (`CONVEX_AGENT_MODE=anonymous bunx convex dev`), which needs no account.

Preview URL: https://portfolio.anders-jipwouo.workers.dev

## Pending

### Ticket 04 · GitHub OAuth app for the CMS sign-in (dev)

Run `scripts/wizard/github-oauth.sh` from the repo root of the checkout whose `.env.local` links the cloud dev deployment. It:

1. Reads the dev deployment's HTTP actions URL and shows the callback URL, `https://<deployment>.convex.site/oauth/github/callback`.
2. Opens GitHub → Settings → Developer settings → OAuth Apps → New, with the name, homepage (`http://localhost:3000`) and callback to fill in.
3. Asks for the Client ID and the client secret (hidden) and sets `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` on the dev deployment with `bunx convex env set` (the secret through stdin; nothing is written to disk).

`convex/convex.config.ts` requires both values: until they are set, pushes to the dev deployment fail. The other values of the sign-in (`OWNER_GITHUB_IDS`, `AUTH_REDIRECT_ORIGINS`) are set by the coordinating session, not by this wizard. Production gets its own OAuth app (its callback is the production deployment's URL) with the production deployment's ticket.

### Ticket 12 · R2 bucket and keys for Media (dev)

Run `scripts/wizard/r2-media.sh` from the repo root of the checkout whose `.env.local` links the cloud dev deployment, signed in to the personal Cloudflare account. It walks you through:

1. Creating the bucket (`portfolio-media`) in R2.
2. Copying the account ID (not secret).
3. A public domain for the bucket: a custom domain such as `media.<your domain>` (needed for Image transformations), or the r2.dev development URL meanwhile.
4. The bucket's CORS rule (printed by the wizard): `PUT`, `GET`, `HEAD` with header `Content-Type`, from `http://localhost:3000` and `https://portfolio.anders-jipwouo.workers.dev` (add the production origin later).
5. A lifecycle rule `expire-incoming`: prefix `incoming/`, delete objects after 1 day. The CMS uploads under `incoming/` and moves each checked file to `media/`, so this only removes uploads nobody completed. Never on `media/`.
6. Two response-header Transform Rules on the media domain's zone (skip while on r2.dev): `X-Content-Type-Options: nosniff` for every response of the media host, and `Content-Disposition: attachment` for paths ending in `.pdf` (the CV downloads instead of opening inside the media origin).
7. An R2 API token with **Object Read & Write on this bucket only**; the Access Key ID and the Secret Access Key go straight to the Convex env (`R2_ACCOUNT_ID`, `R2_BUCKET`, `MEDIA_PUBLIC_ORIGIN`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`; the secret through stdin, nothing on disk).
8. Later, with the production domain: Image transformations on that zone (Images → Transformations → Enable), its sources allowing the media domain, and `IMAGE_TRANSFORM_ORIGIN` (e.g. `https://example.com`). Until then images are served as uploaded.

The five storage values are all-or-none: with only some set, Media refuses to load. Production gets its own token (and may share the bucket or get its own) with the production deployment's ticket.

### Ticket 14 · Anthropic key for the AI assistant (dev)

Run `scripts/wizard/anthropic-key.sh` from the repo root of the checkout whose `.env.local` links the cloud dev deployment. It walks you through creating an API key in the Anthropic Console (name it for this site, give its workspace a spend limit) and sets `ANTHROPIC_API_KEY` (read hidden, sent through stdin, never written to disk) and optionally `AI_MONTHLY_BUDGET_USD` (default 10) in the Convex env of that deployment. Until the key is set the AI panels say the assistant is not active and the rest of the CMS works as before. Production gets its own key with the production deployment's ticket. `AI_PROVIDER=fake` is for the local backend only (e2e): it is ignored on any cloud deployment.

### Launch · Convex production and the Worker on planck-anders.com (ticket 17, only once every launch block is closed)

Run `scripts/wizard/cloudflare-launch.sh` from the repo root of the main checkout (its `.env.local` links the project through the dev deployment, which the wizard never writes to), on the commit to launch, signed in to Convex, Wrangler and GitHub. On every start, before anything is deployed, it fetches, stops unless `HEAD` is the remote branch, and runs `bun install --frozen-lockfile`, so the Convex functions and both Worker builds are that commit. It asks for the production deployment name and HTTP Actions URL and refuses the dev ones, then, with a confirmation at every step:

1. The production GitHub OAuth app (homepage `https://planck-anders.com`, callback on the production `.convex.site`): `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `OWNER_GITHUB_IDS`, `AUTH_REDIRECT_ORIGINS=https://planck-anders.com`.
2. R2: the media domain `media.planck-anders.com`, the production origin in the bucket's CORS rule and the two Transform Rules; then a token with Object Read & Write on `portfolio-media` only, and the five storage values (`MEDIA_PUBLIC_ORIGIN=https://media.planck-anders.com`), plus `IMAGE_TRANSFORM_ORIGIN` if Image transformations are on.
3. The Anthropic key (`ANTHROPIC_API_KEY`, optional `AI_MONTHLY_BUDGET_USD`).
4. Optional `GITHUB_TOKEN`: a fine-grained token, public repositories only, read-only (never the `gh` CLI's token). Without it the seed reads GitHub anonymously, under a limit shared by everyone on your IP, and can stop on it.
5. `RESERVED_TERMS_SALT` and `PREVIEW_TOKEN_SECRET`, generated and piped straight in. Convex Auth needs no keys of its own.
6. `bunx convex deploy`, which stops before pushing unless the target is the production URL.
7. Production's content is the seed (no import from dev): `seed:seedDeployment` (metrics, a first reading of every automated source, then the content) and `seed:publishSeedNote`. Then the data steps on that data: `metrics:fillMissingUnits` (check `unknownKeys`), `history:backfillVersionedDocuments`, `history:addInitialVersions`.
8. The build with the production Convex URL and `wrangler deploy` without `SITE_ORIGIN` (pages stay `noindex`).
9. A pause while you check the site on the domain, the sign-in, an upload, Inclinazione 5/8 and the Tema draft against the code defaults.
10. `SITE_ORIGIN` in `wrangler.jsonc` `vars`, a second build and deploy. Commit that change. If that build or deploy fails, `wrangler.jsonc` goes back as committed.

Secrets are typed hidden and reach Convex through stdin; nothing secret is printed or written to disk. An empty value stops the wizard without marking the step done. Progress and the public values live in `~/.local/state/portfolio-launch/`, so a run stopped anywhere resumes where it left off. Detaching Vercel and the merge to `master` come after, outside the wizard.

## Later tickets

- **Content of the nine projects (ticket 09).** The seed leaves these empty or out on purpose; the CMS (Progetti) shows them as missing until written: "Cosa ho imparato" for every project (the mockups only had the placeholder "[Due o tre righe tue.]"); the pizzeria's client need; LECO's users; the links (repo, npm, live) of each project; and the numbers (add each metric in Fonti, then reference it as `{{m:key}}` in "In breve" and the copy; the seed has none that the mockups do not source). Translations (EN, FR, ES) fall back to Italian field by field until written.
  A deployment seeded by ticket 08 keeps its five old projects (only title and line, the new fields read as defaults): ticket 09's seed adds the four missing ones but never overwrites a live project. For the full seed copy of the five, either write it in Progetti or, on a throwaway dev deployment, clear the `projects`, `versions` and `publishedPointers` rows of `project` and run `seed:publishSeedContent` again.

- **Translations (ticket 13).** Nothing to provision, nothing to write: the seed publishes every text in English, French and German as well as Italian, so no public page shows the fallback notice. On a deployment published before the translations, `seed:updateSeedHome` and `seed:updateSeedPages` fill the empty translated fields (never a text you wrote; a field whose Italian you changed is skipped and listed); run them with `dryRun: true` first to see what they would write. You approved the table on 29 December 2026 (`convex/model/seed/review.json`, sha256 `d509c7bc…`), so nothing is left to you for these texts: a new deployment's seed publishes them reviewed; on one updated with those two commands, `seed:markSeedTranslationsReviewed` marks reviewed the texts still identical to the table and lists the rest. Only a new or changed text is "da rivedere" in Traduzioni, for you to review. What you approved is `convex/model/seed/approved.json` (one fingerprint per translation, `convex/model/seed/approved.ts`); no test writes it, and a fingerprint is added only after your yes to that text. The glossary is seeded from the mockup (diff, worktree, commit, PR kept; lastra renamed): add or correct terms in Traduzioni.

- **`SITE_ORIGIN` (with the production domain).** Set the Worker var `SITE_ORIGIN` to the bare production origin (`https://planck-anders.com`, no path or trailing slash) in `wrangler.jsonc` `vars`, never in the Cloudflare dashboard: `wrangler deploy` overrides variables changed in the dashboard with the file's ([Wrangler configuration → Source of truth](https://developers.cloudflare.com/workers/wrangler/configuration/#source-of-truth)). `scripts/wizard/cloudflare-launch.sh` adds it after the owner has checked the site on the domain. Until it is set, canonical, hreflang and `og:url` use the request's own origin and every page carries `noindex`; once set, they point at it and only that host is indexed (`*.workers.dev` previews stay `noindex`). Read by `src/shared/config/env.ts` (ticket 06).

- **`RESERVED_TERMS_SALT` (set on the cloud dev deployment by the parent session).** Each deployment gets its own random value of at least 32 bytes (production with its deployment); the owner then enters the reserved terms in Regole on that deployment, since the stored hashes depend on the salt.

- **Seed of a new deployment (production at the cutover).** After the first push, run `bunx convex run seed:seedDeployment` against it (the parent session can run it; nothing to enter; on production the launch wizard runs it, then `seed:publishSeedNote`). It creates the metrics, reads the npm and GitHub sources once, then publishes the seed content, which the publish rules refuse while a source it cites has no value. If a source does not answer it stops and names the source's key; running it again resumes from there.

- Convex production, its env vars and the Worker on the domain: see Launch above.

- **Cronologia backfill (ticket 15b, once per deployment that already has versions).** Versions written before ticket 15b have no row in `versionedDocuments`, so Cronologia would not list their documents. After pushing the new functions, run `bunx convex run history:backfillVersionedDocuments` against that deployment (the parent session can run it; nothing to enter). It reads the versions a page at a time, chains itself, and rewrites each document row with exact values, so running it again changes nothing.

- **Initial versions (S-D9, once per deployment that already has versions, after the backfill above).** Documents published before S-D9 have no version of how they were before their first publish, so Cronologia cannot undo that publish. After pushing the new functions, run `bunx convex run history:addInitialVersions` against that deployment, production included at the cutover, next to `metrics:fillMissingUnits` (the parent session can run it; nothing to enter). It answers `{ added }`; a second run adds nothing.

- **Navigation, SEO and slugs (ticket 16).** Nothing to provision. Content only the owner can write, in Navigazione e SEO: the title and description of each page in each language, an image for each page's share preview, and the redirects of old addresses. The address of a project or note in a language is written in that document's own editor (SEO tab of a project, Pubblicazione of a note, in the language's copy); if left empty the key is the address. A deployment that saved addresses in Navigazione before this move runs `bunx convex run siteSettings:moveSlugsIntoDocuments` once after the push (nothing to enter; running it again changes nothing). Sitemap and robots stay closed until `SITE_ORIGIN` is set (see above). In Tema and Animazioni, publish once to move the site off the defaults.


- **Old `appearance` rows (ticket 16, before pushing, only if a push fails on the `appearance` table).** Rows written by the removed `appearance.publish` command have no `key`, `revision` or `updatedAt`, and the new schema refuses them. In the Convex dashboard of that deployment open Data → `appearance`, delete the rows without a `key`, then push again. The site shows the default theme until you publish from Tema.

- **Retired addresses backfill (ticket 16, once per deployment that already has releases).** After pushing the new functions, run `bunx convex run siteSettings:backfillRetiredAddresses` against that deployment (nothing to enter). It reads the releases that went live, a page at a time, chains itself, and records the addresses each one replaced, so links shared before the push still redirect; running it again changes nothing.
