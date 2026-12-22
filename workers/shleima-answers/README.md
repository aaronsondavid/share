# Shleima question review

One Cloudflare Worker, `shleima-answers`, on GTMRush's Cloudflare account. It serves everything:

| Address | What it is | File |
| --- | --- | --- |
| `/` | The review page for Akiva, Abby and David | `src/page.html` |
| `/results` | Everyone's answers, side by side. Needs the key | `src/viewer.html` |
| `/answers` | Saves answers (POST) and lists them with the key (GET) | `src/index.js` |

Answers are in a private D1 database, never in this repo. Don't commit answers, keys or `.dev.vars`.

## Changing things

Edit a file here and push to `main`. Cloudflare builds and deploys it once this repo is connected (Worker > Settings > Builds, root directory `workers/shleima-answers`).

- **A new round:** in `src/page.html`, change `REVIEW` and `KEY` together. Old answers stay, and `/results` shows each round separately.
- **The database layout:** changing `schema.sql` does nothing by itself. Run it with `npx wrangler d1 execute shleima-answers --remote --file schema.sql`.
- **The key:** it's a Worker secret. Change it with `npx wrangler secret put VIEW_KEY`.

## Trying it locally

Put `VIEW_KEY=test` in `.dev.vars`, then run `npm install`, `npx wrangler d1 execute shleima-answers --local --file schema.sql` and `npm run dev`.
