const crypto = require("crypto");
const store = require("../shared/store");
const dataService = require("../shared/dataService");
const { text } = require("../shared/validate");
const { createSubmission } = require("../shared/submission");
const { readKyc, discardUploads, maskedKyc } = require("../shared/kyc");
const { findActiveZone } = require("../shared/zoneGeo");
const { getLatestProfileRequest, submitProfileUpdate } = require("../shared/profileUpdate");
const wallet = require("../shared/wallet");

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

/** Reporter as shown to the reporter and in admin lists: KYC numbers masked, no files. */
const publicReporter = ({ passwordHash, sessionHash, _id, kyc, ...rest }) => ({
  ...rest,
  kycStatus: rest.kycStatus || "not_submitted",
  kycSummary: maskedKyc(kyc),
});

/** Sign up = account + zone + full KYC (multipart, documents via kycUpload). */
async function register(req, res) {
  const body = req.body || {};
  const name = text(body.name, 80);
  const phone = text(body.phone, 15).replace(/\D/g, "");
  const password = String(body.password ?? "");
  const fail = (status, error) => {
    discardUploads(req);
    return res.status(status).json({ error });
  };

  if (!name) return fail(400, "Name is required");
  if (phone.length !== 10) return fail(400, "Enter a valid 10-digit mobile number");
  if (password.length < 6) return fail(400, "Password must be at least 6 characters");
  const zone = await findActiveZone(body.zoneId);
  if (!zone) return fail(400, "Select your working zone");
  if (await store.findOne("reporters", { phone })) {
    return fail(409, "This mobile number is already registered");
  }
  const { kyc, error } = readKyc(req, { fallbackName: name });
  if (error) return res.status(400).json({ error });

  let id;
  do {
    id = `REP-${crypto.randomInt(100000, 1000000)}`;
  } while (await store.findOne("reporters", { id }));

  const reporter = await store.insert("reporters", {
    id,
    name,
    phone,
    email: kyc.personal.email,
    state: text(body.state, 60) || kyc.personal.state,
    district: text(body.district, 60) || kyc.personal.city,
    zoneId: zone.id,
    passwordHash: hashPassword(password),
    status: "pending",
    kyc,
    kycStatus: "pending",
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
  const [submissions, walletInfo, state, zone] = await Promise.all([
    store.list("submissions", { reporterId: req.reporter.id }),
    wallet.getWallet("reporter", req.reporter.id),
    dataService.getAllState(),
    store.findOne("zones", { id: req.reporter.zoneId || "" }),
  ]);
  const articles = new Map(state.articles.map((a) => [a.id, a]));
  const news = submissions.map((s) => ({
    ...s,
    views: articles.get(s.articleId)?.views || 0,
    likes: articles.get(s.articleId)?.likes || 0,
  }));
  const sum = (items, key) => items.reduce((total, item) => total + (item[key] || 0), 0);

  res.json({
    reporter: { ...publicReporter(req.reporter), zoneName: zone?.name || "" },
    news,
    totals: {
      news: news.length,
      views: sum(news, "views"),
      likes: sum(news, "likes"),
      balance: walletInfo.balance,
      earned: walletInfo.earned,
      withdrawn: walletInfo.withdrawn,
    },
  });
}

async function submitNews(req, res) {
  if (req.reporter.status !== "approved") {
    return res.status(403).json({ error: "Your Reporter ID is not approved by admin yet" });
  }
  const { submission, error } = await createSubmission(req.body, {
    source: "reporter",
    reporterId: req.reporter.id,
    zoneId: req.reporter.zoneId,
    state: req.reporter.state,
    district: req.reporter.district,
  });
  if (error) return res.status(400).json({ error });
  res.status(201).json({ submission });
}

/** POST /kyc (multipart): KYC for older reporters without one, or again after a rejection. */
async function resubmitKyc(req, res) {
  if (["pending", "verified"].includes(req.reporter.kycStatus)) {
    discardUploads(req);
    return res.status(409).json({ error: "Your KYC is already submitted" });
  }
  const zone = await findActiveZone(req.body?.zoneId);
  const { kyc, error } = readKyc(req, { fallbackName: req.reporter.name });
  if (error) return res.status(400).json({ error });
  const reporter = await store.update("reporters", req.reporter.id, {
    kyc,
    kycStatus: "pending",
    kycNote: "",
    zoneId: zone?.id || req.reporter.zoneId,
  });
  res.json({ reporter: publicReporter(reporter) });
}

async function getWallet(req, res) {
  res.json(await wallet.walletFor("reporter", req.reporter));
}

/** POST /wallet/withdraw { amount }: ask the admin to pay out part of the balance. */
async function withdraw(req, res) {
  const result = await wallet.requestWithdrawal("reporter", req.reporter, req.body?.amount);
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.status(201).json(result);
}

async function getProfileRequest(req, res) {
  const [request, zone] = await Promise.all([
    getLatestProfileRequest("reporter", req.reporter.id),
    store.findOne("zones", { id: req.reporter.zoneId || "" }),
  ]);
  const p = req.reporter.kyc?.personal || {};
  const b = req.reporter.kyc?.bank || {};
  const d = req.reporter.kyc?.documents || {};
  res.json({
    request,
    profile: {
      name: req.reporter.name || "",
      phone: req.reporter.phone || "",
      zoneId: req.reporter.zoneId || "",
      zoneName: zone?.name || "",
      kycStatus: req.reporter.kycStatus || "not_submitted",
      fullName: p.fullName || req.reporter.name || "",
      dob: p.dob || "",
      email: p.email || req.reporter.email || "",
      address: p.address || "",
      city: p.city || req.reporter.district || "",
      state: p.state || req.reporter.state || "",
      pincode: p.pincode || "",
      aadhaarNumber: d.aadhaarNumber || "",
      panNumber: d.panNumber || "",
      accountHolderName: b.accountHolderName || "",
      accountNumber: b.accountNumber || "",
      ifscCode: b.ifscCode || "",
      bankName: b.bankName || "",
      accountType: b.accountType || "savings",
    },
  });
}

async function requestProfileUpdate(req, res) {
  const result = await submitProfileUpdate("reporter", req.reporter, req);
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.status(201).json(result);
}

module.exports = { getWallet, withdraw, resubmitKyc, getProfileRequest, requestProfileUpdate, register, login, requireReporter, getDashboard, submitNews, publicReporter };
