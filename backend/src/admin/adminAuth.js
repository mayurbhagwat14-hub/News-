// Single-admin login. Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.
// Tokens are signed with a key derived from them, so they survive server
// restarts and all stop working when either one is changed.
const crypto = require("crypto");

const SESSION_MS = 12 * 3600 * 1000;
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
const attempts = new Map(); // ip -> { count, resetAt }

const sha256 = (value) => crypto.createHash("sha256").update(value).digest();

function sign(expires) {
  return crypto
    .createHmac("sha256", sha256(`news-admin:${process.env.ADMIN_EMAIL}:${process.env.ADMIN_PASSWORD}`))
    .update(String(expires))
    .digest("hex");
}

const safeEqual = (a, b) => crypto.timingSafeEqual(sha256(a), sha256(b));
const normalizeEmail = (value) => String(value ?? "").trim().toLowerCase();
const isConfigured = () => Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);

function login(req, res) {
  if (!isConfigured()) {
    return res
      .status(503)
      .json({ error: "Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env and restart the server" });
  }

  const now = Date.now();
  let entry = attempts.get(req.ip);
  if (!entry || entry.resetAt < now) entry = { count: 0, resetAt: now + LOCK_MS };
  if (entry.count >= MAX_ATTEMPTS) {
    return res.status(429).json({ error: "Too many wrong attempts. Try again after 15 minutes." });
  }

  const emailOk = safeEqual(normalizeEmail(req.body?.email), normalizeEmail(process.env.ADMIN_EMAIL));
  const passwordOk = safeEqual(String(req.body?.password ?? ""), process.env.ADMIN_PASSWORD);
  if (!emailOk || !passwordOk) {
    attempts.set(req.ip, { ...entry, count: entry.count + 1 });
    return res.status(401).json({ error: "Wrong email or password" });
  }

  attempts.delete(req.ip);
  const expires = now + SESSION_MS;
  res.json({ token: `${expires}.${sign(expires)}` });
}

function requireAdmin(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  const [expires, signature] = token.split(".");
  const valid =
    isConfigured() &&
    signature &&
    Number(expires) > Date.now() &&
    safeEqual(signature, sign(expires));

  if (!valid) return res.status(401).json({ error: "Admin login required" });
  next();
}

module.exports = { login, requireAdmin };
