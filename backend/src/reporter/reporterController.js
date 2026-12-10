const crypto = require("crypto");
const store = require("../shared/store");
const dataService = require("../shared/dataService");
const { text, isSafeUrl } = require("../shared/validate");

const sha256 = (value) => crypto.createHash("sha256").update(value).digest("hex");

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

function checkPassword(password, stored) {
  const [salt] = String(stored).split(":");
  const a = Buffer.from(hashPassword(password, salt));
  const b = Buffer.from(String(stored));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const publicReporter = ({ passwordHash, sessionHash, _id, ...rest }) => rest;

async function register(req, res) {
  const body = req.body || {};
  const name = text(body.name, 80);
  const phone = text(body.phone, 15).replace(/\D/g, "");
  const password = String(body.password ?? "");

  if (!name) return res.status(400).json({ error: "Name is required" });
  if (phone.length < 10) return res.status(400).json({ error: "Enter a valid mobile number" });
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }
  if (await store.findOne("reporters", { phone })) {
    return res.status(409).json({ error: "This mobile number is already registered" });
  }

  let id;
  do {
    id = `REP-${crypto.randomInt(100000, 1000000)}`;
  } while (await store.findOne("reporters", { id }));

  const reporter = await store.insert("reporters", {
    id,
    name,
    phone,
    email: text(body.email, 120),
    state: text(body.state, 60),
    district: text(body.district, 60),
    passwordHash: hashPassword(password),
    status: "pending",
  });
  res.status(201).json({ reporter: publicReporter(reporter) });
}

async function login(req, res) {
  const loginId = text(req.body?.loginId, 20);
  const reporter =
    (await store.findOne("reporters", { id: loginId.toUpperCase() })) ||
    (await store.findOne("reporters", { phone: loginId }));

  if (!reporter || !checkPassword(String(req.body?.password ?? ""), reporter.passwordHash)) {
    return res.status(401).json({ error: "Wrong Reporter ID / mobile or password" });
  }

  const token = crypto.randomBytes(32).toString("hex");
  await store.update("reporters", reporter.id, { sessionHash: sha256(token) });
  res.json({ token, reporter: publicReporter(reporter) });
}

async function requireReporter(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  const reporter = token && (await store.findOne("reporters", { sessionHash: sha256(token) }));
  if (!reporter) return res.status(401).json({ error: "Please log in again" });
  req.reporter = reporter;
  next();
}

async function getDashboard(req, res) {
  const [submissions, payments, state] = await Promise.all([
    store.list("submissions", { reporterId: req.reporter.id }),
    store.list("payments", { reporterId: req.reporter.id }),
    dataService.getAllState(),
  ]);
  const articles = new Map(state.articles.map((a) => [a.id, a]));
  const news = submissions.map((s) => ({
    ...s,
    views: articles.get(s.articleId)?.views || 0,
    likes: articles.get(s.articleId)?.likes || 0,
  }));
  const sum = (items, key) => items.reduce((total, item) => total + (item[key] || 0), 0);

  res.json({
    reporter: publicReporter(req.reporter),
    news,
    payments,
    totals: {
      news: news.length,
      views: sum(news, "views"),
      likes: sum(news, "likes"),
      paid: sum(payments.filter((p) => p.status === "paid"), "amount"),
      due: sum(payments.filter((p) => p.status !== "paid"), "amount"),
    },
  });
}

async function submitNews(req, res) {
  if (req.reporter.status !== "approved") {
    return res.status(403).json({ error: "Your Reporter ID is not approved by admin yet" });
  }
  const body = req.body || {};
  const title = text(body.title, 200);
  const description = text(body.description, 10000);
  const imageUrl = text(body.imageUrl, 1000);
  const videoUrl = text(body.videoUrl, 1000);
  const contentType = ["article", "video", "story"].includes(body.contentType)
    ? body.contentType
    : "article";

  if (!title || !description) {
    return res.status(400).json({ error: "Headline and news details are required" });
  }
  if ([imageUrl, videoUrl].some((url) => url && !isSafeUrl(url))) {
    return res.status(400).json({ error: "Photo and video links must start with http:// or https://" });
  }
  if (contentType === "video" && !videoUrl) {
    return res.status(400).json({ error: "Video news needs a video link" });
  }

  const submission = await store.insert("submissions", {
    reporterId: req.reporter.id,
    title,
    description,
    contentType,
    filterCategory: text(body.filterCategory, 30) || "state",
    language: text(body.language, 5) || "en",
    state: text(body.state, 60) || req.reporter.state,
    district: text(body.district, 60) || req.reporter.district,
    imageUrl,
    videoUrl,
    status: "pending",
    adminNote: "",
    articleId: "",
  });
  res.status(201).json({ submission });
}

module.exports = { register, login, requireReporter, getDashboard, submitNews, publicReporter };
