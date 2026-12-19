// Wallet for users and reporters: money earned from views of their published news,
// and withdrawal requests the admin pays by hand (bank / UPI) and closes with the UTR.
//
// Earning rule (set by the admin, separately for users and reporters):
//   every `views` unique views of one article pays `amount` rupees. Only full blocks pay:
//   at 1000 views = ₹10, an article with 1500 views has earned ₹10 and the next ₹10
//   comes at 2000. A rate change applies to views not yet paid for.
//
// A unique view = one viewer (logged-in account, else IP + browser) per article per 24 hours,
// and never the uploader's own views. The public `views` count is not changed by this.
const crypto = require("crypto");
const store = require("./store");
const { isMongoReady } = require("../config/database");
const { readDb, writeDb } = require("./db");
const Article = require("../models/Article");

const OWNER_TYPES = ["user", "reporter"];
const OWNER_COLLECTION = { user: "users", reporter: "reporters" };
const SETTINGS_ID = "earnings";
const DEFAULT_RATE = { enabled: false, views: 1000, amount: 10, minWithdrawal: 100 };

const round2 = (n) => Math.round(Number(n) * 100) / 100;
const sum = (items) => round2(items.reduce((total, item) => total + (Number(item.amount) || 0), 0));
const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");

// ---------- Settings ----------

async function getSettings() {
  const doc = await store.findOne("settings", { id: SETTINGS_ID });
  const value = doc?.value || {};
  return {
    user: { ...DEFAULT_RATE, ...value.user },
    reporter: { ...DEFAULT_RATE, ...value.reporter },
  };
}

/** Validate one rate block from the admin form. Returns { rate } or { error }. */
function readRate(input = {}, label) {
  const views = Math.floor(Number(input.views));
  const amount = round2(input.amount);
  const minWithdrawal = round2(input.minWithdrawal);
  if (!Number.isFinite(views) || views < 1 || views > 10_000_000) {
    return { error: `${label}: views per payout must be between 1 and 1,00,00,000` };
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000) {
    return { error: `${label}: amount must be more than ₹0 and at most ₹1,00,000` };
  }
  if (!Number.isFinite(minWithdrawal) || minWithdrawal < 1 || minWithdrawal > 1_000_000) {
    return { error: `${label}: minimum withdrawal must be between ₹1 and ₹10,00,000` };
  }
  return { rate: { enabled: input.enabled === true, views, amount, minWithdrawal } };
}

async function saveSettings(body = {}) {
  const user = readRate(body.user, "Users");
  if (user.error) return { error: user.error };
  const reporter = readRate(body.reporter, "Reporters");
  if (reporter.error) return { error: reporter.error };
  const value = { user: user.rate, reporter: reporter.rate };
  const saved = (await store.update("settings", SETTINGS_ID, { value })) ||
    (await store.insert("settings", { id: SETTINGS_ID, value }));
  return { settings: { ...saved.value } };
}

// ---------- Unique views ----------

const DEDUPE_MS = 24 * 3600 * 1000;
const seenViews = new Map(); // "articleId|viewer" -> expiresAt
setInterval(() => {
  const now = Date.now();
  for (const [key, expiresAt] of seenViews) if (expiresAt < now) seenViews.delete(key);
}, 3600 * 1000).unref();

/** Who is viewing: { userId?, reporterId?, key }. Tokens are optional (the news API is public). */
async function identifyViewer(req) {
  const userToken = (req.headers.authorization || "").replace(/^Bearer /, "").trim();
  const reporterToken = String(req.headers["x-reporter-token"] || "").trim();
  const [user, reporter] = await Promise.all([
    userToken ? store.findOne("users", { sessionHash: sha256(userToken) }) : null,
    reporterToken ? store.findOne("reporters", { sessionHash: sha256(reporterToken) }) : null,
  ]);
  const key = user
    ? `u:${user.id}`
    : reporter
      ? `r:${reporter.id}`
      : `a:${sha256(`${req.ip}|${req.headers["user-agent"] || ""}`)}`;
  return { userId: user?.id, reporterId: reporter?.id, key };
}

/** Owner of an article that can earn: { ownerType, ownerId } or null (admin-written news). */
function articleOwner(article) {
  if (article.reporterId) return { ownerType: "reporter", ownerId: article.reporterId };
  if (article.userId) return { ownerType: "user", ownerId: article.userId };
  return null;
}

async function addEarnView(articleId) {
  if (isMongoReady()) {
    return Article.findOneAndUpdate({ id: articleId }, { $inc: { earnViews: 1 } }, { returnDocument: "after" }).lean();
  }
  const db = readDb();
  const article = db.articles.find((a) => a.id === articleId);
  if (!article) return null;
  article.earnViews = (article.earnViews || 0) + 1;
  writeDb(db);
  return article;
}

/** Move `creditedViews` from `from` to `from + by`, only if nobody else did it first. */
async function claimViews(articleId, from, by) {
  if (isMongoReady()) {
    const filter = from === 0
      ? { id: articleId, $or: [{ creditedViews: 0 }, { creditedViews: { $exists: false } }] }
      : { id: articleId, creditedViews: from };
    return Boolean(await Article.findOneAndUpdate(filter, { $inc: { creditedViews: by } }).lean());
  }
  const db = readDb();
  const article = db.articles.find((a) => a.id === articleId);
  if (!article || (article.creditedViews || 0) !== from) return false;
  article.creditedViews = from + by;
  writeDb(db);
  return true;
}

/**
 * Count a view of a published article for its uploader's earnings and pay any
 * block it completes. Safe to call for every article open; never throws.
 */
async function recordView(article, req) {
  try {
    const owner = article && articleOwner(article);
    if (!owner) return;
    const rate = (await getSettings())[owner.ownerType];
    if (!rate.enabled) return;

    const viewer = await identifyViewer(req);
    if (viewer.userId === article.userId && article.userId) return;
    if (viewer.reporterId === article.reporterId && article.reporterId) return;
    const seenKey = `${article.id}|${viewer.key}`;
    if ((seenViews.get(seenKey) || 0) > Date.now()) return;
    seenViews.set(seenKey, Date.now() + DEDUPE_MS);

    let current = await addEarnView(article.id);
    // Normally at most one block; more only right after the admin lowers `views`.
    for (let i = 0; current && i < 20; i += 1) {
      const credited = current.creditedViews || 0;
      if ((current.earnViews || 0) - credited < rate.views) break;
      if (await claimViews(article.id, credited, rate.views)) {
        await store.insert("walletTxns", {
          // Derived from the claimed range, so the same block can never be paid twice.
          id: `ern-${article.id}-${credited}`,
          ...owner,
          type: "earning",
          amount: rate.amount,
          articleId: article.id,
          views: rate.views,
          note: `${rate.views} views on "${String(article.title || "").slice(0, 80)}"`,
        });
      }
      current = isMongoReady()
        ? await Article.findOne({ id: article.id }).lean()
        : readDb().articles.find((a) => a.id === article.id);
    }
  } catch (err) {
    console.error("Wallet: could not record view earning:", err.message);
  }
}

// ---------- Balance ----------

function summarize(txns, withdrawals) {
  const earned = sum(txns);
  const pending = sum(withdrawals.filter((w) => w.status === "pending"));
  const withdrawn = sum(withdrawals.filter((w) => w.status === "paid"));
  return { earned, pending, withdrawn, balance: round2(earned - pending - withdrawn) };
}

async function getWallet(ownerType, ownerId) {
  const [txns, withdrawals] = await Promise.all([
    store.list("walletTxns", { ownerType, ownerId }),
    store.list("withdrawals", { ownerType, ownerId }),
  ]);
  return { ...summarize(txns, withdrawals), txns, withdrawals };
}

const last4 = (v) => (v ? `XXXX${String(v).slice(-4)}` : "");

/** Withdrawal as its owner sees it: bank account masked. */
const ownWithdrawal = ({ bank, ...w }) => ({
  ...w,
  bank: bank ? { bankName: bank.bankName, accountNumber: last4(bank.accountNumber) } : null,
});

/** Wallet as shown to a user or reporter, with the rate that applies to them. */
async function walletFor(ownerType, owner) {
  const [wallet, settings] = await Promise.all([getWallet(ownerType, owner.id), getSettings()]);
  const { enabled, views, amount, minWithdrawal } = settings[ownerType];
  return {
    ...wallet,
    withdrawals: wallet.withdrawals.map(ownWithdrawal),
    rate: { enabled, views, amount, minWithdrawal },
    canWithdraw: owner.kycStatus === "verified",
  };
}

// One balance-changing action at a time per wallet (this server is a single process).
const locks = new Map();
function withLock(key, task) {
  const run = (locks.get(key) || Promise.resolve()).then(task, task);
  const tail = run.catch(() => {});
  locks.set(key, tail);
  tail.then(() => locks.get(key) === tail && locks.delete(key));
  return run;
}

/** A user or reporter asks for `amount` from their balance. Returns { withdrawal } or { status, error }. */
function requestWithdrawal(ownerType, owner, rawAmount) {
  return withLock(`${ownerType}:${owner.id}`, async () => {
    const amount = round2(rawAmount);
    const bank = owner.kyc?.bank;
    if (owner.kycStatus !== "verified" || !bank?.accountNumber) {
      return { status: 403, error: "Your KYC with bank details must be verified before you can withdraw" };
    }
    const [{ balance, withdrawals }, settings] = await Promise.all([getWallet(ownerType, owner.id), getSettings()]);
    const { minWithdrawal } = settings[ownerType];
    if (withdrawals.some((w) => w.status === "pending")) {
      return { status: 409, error: "You already have a withdrawal request waiting for admin" };
    }
    if (!Number.isFinite(amount) || amount <= 0) return { status: 400, error: "Enter a valid amount" };
    if (amount < minWithdrawal) return { status: 400, error: `Minimum withdrawal is ₹${minWithdrawal}` };
    if (amount > balance) return { status: 400, error: `You can withdraw at most ₹${balance}` };

    const withdrawal = await store.insert("withdrawals", {
      ownerType,
      ownerId: owner.id,
      ownerName: owner.name || "",
      amount,
      status: "pending",
      bank: {
        accountHolderName: bank.accountHolderName,
        accountNumber: bank.accountNumber,
        ifscCode: bank.ifscCode,
        bankName: bank.bankName,
        accountType: bank.accountType,
      },
      utr: "",
      adminNote: "",
      reviewedAt: "",
    });
    return { withdrawal: ownWithdrawal(withdrawal) };
  });
}

// ---------- Admin ----------

async function findWithdrawal(id) {
  return store.findOne("withdrawals", { id: String(id || "") });
}

/** Admin closes a pending request: action "pay" (needs the transfer's UTR) or "reject". */
async function reviewWithdrawal(id, { action, utr, note }) {
  const found = await findWithdrawal(id);
  if (!found) return { status: 404, error: "Withdrawal request not found" };
  return withLock(`${found.ownerType}:${found.ownerId}`, async () => {
    const w = await findWithdrawal(id);
    if (w.status !== "pending") return { status: 409, error: `This request is already ${w.status}` };
    const reviewedAt = new Date().toISOString();
    if (action === "pay") {
      if (!utr) return { status: 400, error: "Enter the UTR / transaction reference of the transfer" };
      return { withdrawal: await store.update("withdrawals", w.id, { status: "paid", utr, adminNote: note, reviewedAt }) };
    }
    if (action === "reject") {
      if (!note) return { status: 400, error: "Write the reason for rejecting" };
      return { withdrawal: await store.update("withdrawals", w.id, { status: "rejected", adminNote: note, reviewedAt }) };
    }
    return { status: 400, error: "Action must be pay or reject" };
  });
}

/** Admin credit (+) or debit (−) on a wallet, e.g. a bonus or a correction. */
async function adjustWallet(ownerType, ownerId, rawAmount, note) {
  if (!OWNER_TYPES.includes(ownerType)) return { status: 400, error: "Unknown account type" };
  const owner = await store.findOne(OWNER_COLLECTION[ownerType], { id: ownerId });
  if (!owner) return { status: 404, error: "Account not found" };
  const amount = round2(rawAmount);
  if (!Number.isFinite(amount) || amount === 0 || Math.abs(amount) > 1_000_000) {
    return { status: 400, error: "Enter an amount (negative to deduct), at most ₹10,00,000" };
  }
  if (!note) return { status: 400, error: "Write a note for this adjustment" };
  return withLock(`${ownerType}:${ownerId}`, async () => {
    const { balance } = await getWallet(ownerType, ownerId);
    if (amount < 0 && balance + amount < 0) {
      return { status: 400, error: `Cannot deduct more than the balance (₹${balance})` };
    }
    const txn = await store.insert("walletTxns", { ownerType, ownerId, type: "adjustment", amount, note });
    return { txn };
  });
}

/** Every user and reporter that has wallet activity, with totals. */
async function listAccounts() {
  const [txns, withdrawals, users, reporters] = await Promise.all([
    store.list("walletTxns"),
    store.list("withdrawals"),
    store.list("users"),
    store.list("reporters"),
  ]);
  const names = new Map([
    ...users.map((u) => [`user:${u.id}`, { name: u.name, phone: u.phone }]),
    ...reporters.map((r) => [`reporter:${r.id}`, { name: r.name, phone: r.phone }]),
  ]);
  const groups = new Map();
  const group = (item) => {
    const key = `${item.ownerType}:${item.ownerId}`;
    if (!groups.has(key)) groups.set(key, { ownerType: item.ownerType, ownerId: item.ownerId, txns: [], withdrawals: [] });
    return groups.get(key);
  };
  txns.forEach((t) => group(t).txns.push(t));
  withdrawals.forEach((w) => group(w).withdrawals.push(w));
  return [...groups.entries()]
    .map(([key, g]) => ({
      ownerType: g.ownerType,
      ownerId: g.ownerId,
      ...names.get(key),
      ...summarize(g.txns, g.withdrawals),
      earningCount: g.txns.filter((t) => t.type === "earning").length,
    }))
    .sort((a, b) => b.earned - a.earned);
}

module.exports = {
  OWNER_TYPES,
  OWNER_COLLECTION,
  getSettings,
  saveSettings,
  recordView,
  getWallet,
  walletFor,
  requestWithdrawal,
  reviewWithdrawal,
  adjustWallet,
  listAccounts,
};
