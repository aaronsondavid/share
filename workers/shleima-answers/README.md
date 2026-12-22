# Shleima question review

| What | Where |
| --- | --- |
| The page Akiva and Abby use | `shleima/question-review.html`, live on GitHub Pages |
| The code that saves and shows their answers | this folder, a Cloudflare Worker called `shleima-answers` |
| The answers | a private Cloudflare D1 database, never in this repo |

This repo is public. Don't commit answers, keys or `.dev.vars`.

## Changing things

- **The page:** edit `shleima/question-review.html` and push to `main`. GitHub Pages updates in a minute or two.
- **The saving code:** edit this folder and push to `main`. Cloudflare deploys it once the Worker is connected to this repo (Worker > Settings > Builds, root directory `workers/shleima-answers`).
- **A new round:** in the page, change `REVIEW` and `KEY` together. Old answers stay, and the viewer shows each round separately.
- **The database layout:** changing `schema.sql` does nothing by itself. Run it with `npx wrangler d1 execute shleima-answers --remote --file schema.sql`.

`VIEW_KEY`, the key for reading answers, is a secret on the Worker. Change it with `npx wrangler secret put VIEW_KEY`.

## Trying it locally

Put `VIEW_KEY=test` in `.dev.vars`, then run `npm install`, `npx wrangler d1 execute shleima-answers --local --file schema.sql` and `npm run dev`.
