// Receives answers from the Shleima question review page and shows them to whoever has the key.
import viewer from "./viewer.html";

const PAGE_ORIGIN = "https://aaronsondavid.github.io";
const PEOPLE = ["Akiva", "Abby", "David"];
const MAX_BYTES = 100_000;
const MAX_PER_HOUR = 60;

const cors = { "Access-Control-Allow-Origin": PAGE_ORIGIN, Vary: "Origin" };
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });
const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

async function sameKey(given, real) {
  if (!given || !real) return false;
  const hash = (s) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  const [a, b] = await Promise.all([hash(given), hash(real)]);
  return crypto.subtle.timingSafeEqual(a, b);
}

async function receive(request, env) {
  if (request.headers.get("Origin") !== PAGE_ORIGIN) return json({ error: "Not allowed" }, 403);
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return json({ error: "Too long" }, 413, cors);

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Not readable" }, 400, cors);
  }
  if (!/^[0-9a-f-]{36}$/.test(body?.id) || !PEOPLE.includes(body.who) || !Array.isArray(body.answers))
    return json({ error: "Something is missing" }, 400, cors);

  const answers = body.answers.slice(0, 100).map((a) => ({
    number: Number.isInteger(a?.number) ? a.number : null,
    question: text(a?.question, 200),
    answer: text(a?.answer, 5000),
    note: text(a?.note, 5000),
  }));
  const feedback = text(body.feedback, 10_000);
  if (!answers.length && !feedback.trim()) return json({ error: "Nothing to save" }, 400, cors);

  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM submissions WHERE created_at > strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 hour')",
  ).first("n");
  if (recent >= MAX_PER_HOUR) return json({ error: "Too many right now" }, 429, cors);

  // The page keeps the same id when it retries, so a retry never saves twice.
  await env.DB.prepare(
    "INSERT OR IGNORE INTO submissions (id, review, who, answers, feedback) VALUES (?, ?, ?, ?, ?)",
  )
    .bind(body.id, text(body.review, 20), body.who, JSON.stringify(answers), feedback)
    .run();
  return json({ saved: true }, 200, cors);
}

async function list(request, env) {
  const key = (request.headers.get("Authorization") || "").replace(/^Bearer /, "");
  if (!(await sameKey(key, env.VIEW_KEY))) return json({ error: "Wrong key" }, 401);
  const { results } = await env.DB.prepare(
    "SELECT created_at, review, who, answers, feedback FROM submissions ORDER BY created_at DESC, rowid DESC LIMIT 500",
  ).all();
  return json(results.map((r) => ({ ...r, answers: JSON.parse(r.answers) })));
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    try {
      if (pathname === "/answers" && request.method === "OPTIONS")
        return new Response(null, {
          status: 204,
          headers: { ...cors, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type" },
        });
      if (pathname === "/answers" && request.method === "POST") return await receive(request, env);
      if (pathname === "/answers" && request.method === "GET") return await list(request, env);
      if (pathname === "/" && request.method === "GET")
        return new Response(viewer, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Referrer-Policy": "no-referrer",
            "X-Robots-Tag": "noindex",
            "Content-Security-Policy":
              "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
          },
        });
      return json({ error: "Not found" }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: "Couldn't save" }, 500, cors);
    }
  },
};
