// User login / signup with mobile number + OTP.
// No SMS provider is connected yet: the OTP is printed in the backend console
// and, outside production, also returned as `devOtp` so it can be tested.
const crypto = require("crypto");
const store = require("../shared/store");
const { text } = require("../shared/validate");
const { readKyc, discardUploads, maskedKyc } = require("../shared/kyc");
const { findActiveZone } = require("../shared/zoneGeo");
const { createSubmission } = require("../shared/submission");
const { getLatestProfileRequest, submitProfileUpdate } = require("../shared/profileUpdate");
const wallet = require("../shared/wallet");

const OTP_TTL_MS = 5 * 60 * 1000;
// Until an SMS provider is connected every OTP is this fixed code (DEFAULT_OTP in .env, else 1234).
// USE_DEFAULT_OTP=true keeps the fixed code even in production (testing a deployed app);
// USE_DEFAULT_OTP=false gives a random OTP, which is only printed in the server log.
// When USE_DEFAULT_OTP is not set: fixed code outside production, random in production.
const IS_PROD = process.env.NODE_ENV === "production";
const USE_DEFAULT_OTP = process.env.USE_DEFAULT_OTP
  ? process.env.USE_DEFAULT_OTP.trim().toLowerCase() === "true"
  : !IS_PROD;
const DEFAULT_OTP = /^\d{4}$/.test((process.env.DEFAULT_OTP || "").trim()) ? process.env.DEFAULT_OTP.trim() : "1234";
const MAX_ATTEMPTS = 5;
const pendingOtps = new Map(); // phone -> { otpHash, expiresAt, attempts, name, mode }

const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const cleanPhone = (value) => text(value, 15).replace(/\D/g, "");
/** User as shown to themselves and in admin lists: KYC numbers masked, no files. */
const publicUser = ({ sessionHash, _id, kyc, ...rest }) => ({
  ...rest,
  status: rest.status || "active",
  kycStatus: rest.kycStatus || "not_submitted",
  kycSummary: maskedKyc(kyc),
});

async function sendOtp(req, res) {
  const body = req.body || {};
  const mode = body.mode === "signup" ? "signup" : "login";
  const phone = cleanPhone(body.phone);
  const name = text(body.name, 80);

  if (phone.length !== 10) return res.status(400).json({ error: "Enter a valid 10-digit mobile number" });
  const existing = await store.findOne("users", { phone });

  if (mode === "signup") {
    if (!name) return res.status(400).json({ error: "Name is required" });
    if (existing) return res.status(409).json({ error: "This number is already registered. Please login." });
  } else if (!existing) {
    return res.status(404).json({ error: "No account with this number. Please sign up first." });
  } else if (existing.status === "blocked") {
    return res.status(403).json({ error: "This account is blocked. Please contact support." });
  }

  const otp = USE_DEFAULT_OTP ? DEFAULT_OTP : String(crypto.randomInt(1000, 10000));
  pendingOtps.set(phone, {
    otpHash: sha256(otp),
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    name,
    mode,
  });
  console.log(`[OTP] ${phone}: ${otp}`);

  res.json({
    message: "OTP sent to your mobile number",
    // Show the test code on screen only while it is the fixed one (or in development).
    ...((USE_DEFAULT_OTP || !IS_PROD) && { devOtp: otp }),
  });
}

async function verifyOtp(req, res) {
  const phone = cleanPhone(req.body?.phone);
  const otp = text(req.body?.otp, 4);
  const pending = pendingOtps.get(phone);

  if (!pending || pending.expiresAt < Date.now()) {
    pendingOtps.delete(phone);
    return res.status(400).json({ error: "OTP expired. Please request a new one." });
  }
  if (sha256(otp) !== pending.otpHash) {
    pending.attempts += 1;
    if (pending.attempts >= MAX_ATTEMPTS) pendingOtps.delete(phone);
    return res.status(400).json({ error: "Wrong OTP" });
  }
  pendingOtps.delete(phone);

  let user = await store.findOne("users", { phone });
  if (!user) {
    if (pending.mode !== "signup") return res.status(404).json({ error: "Account not found" });
    user = await store.insert("users", { name: pending.name, phone });
  }

  const token = crypto.randomBytes(32).toString("hex");
  user = await store.update("users", user.id, { sessionHash: sha256(token) });
  res.json({ token, user: publicUser(user) });
}

async function requireUser(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  const user = token && (await store.findOne("users", { sessionHash: sha256(token) }));
  if (!user) return res.status(401).json({ error: "Please log in again" });
  if (user.status === "blocked") return res.status(403).json({ error: "This account is blocked" });
  req.user = user;
  next();
}

async function getMe(req, res) {
  const zone = await store.findOne("zones", { id: req.user.zoneId || "" });
  res.json({ user: { ...publicUser(req.user), zoneName: zone?.name || "" } });
}

/** POST /auth/zone { zoneId }: remember the zone detected from the user's location. */
async function setZone(req, res) {
  const zone = await findActiveZone(req.body?.zoneId);
  if (!zone) return res.status(400).json({ error: "Zone not found" });
  const user = await store.update("users", req.user.id, { zoneId: zone.id });
  res.json({ user: { ...publicUser(user), zoneName: zone.name } });
}

/**
 * POST /auth/kyc (multipart): one-time KYC, asked the first time a user sends news.
 * Can be sent again only after the admin rejects it.
 */
async function submitKyc(req, res) {
  if (["pending", "verified"].includes(req.user.kycStatus)) {
    discardUploads(req);
    return res.status(409).json({ error: "Your KYC is already submitted" });
  }
  const zone = await findActiveZone(req.body?.zoneId);
  if (!zone && !req.user.zoneId) {
    discardUploads(req);
    return res.status(400).json({ error: "Select your zone" });
  }
  const { kyc, error } = readKyc(req, { fallbackName: req.user.name });
  if (error) return res.status(400).json({ error });

  const user = await store.update("users", req.user.id, {
    kyc,
    kycStatus: "pending",
    kycNote: "",
    zoneId: zone?.id || req.user.zoneId,
  });
  res.status(201).json({ user: publicUser(user) });
}

/** POST /submissions: a user's news, allowed once their KYC is submitted. */
async function submitNews(req, res) {
  const { kycStatus } = req.user;
  if (!["pending", "verified"].includes(kycStatus)) {
    return res.status(403).json({
      error: kycStatus === "rejected" ? "Your KYC was rejected. Please submit it again." : "Complete your KYC first",
      kycRequired: true,
    });
  }
  const { submission, error } = await createSubmission(req.body, {
    source: "user",
    userId: req.user.id,
    zoneId: req.user.zoneId,
    state: req.user.kyc?.personal?.state,
    district: req.user.kyc?.personal?.city,
  });
  if (error) return res.status(400).json({ error });
  res.status(201).json({ submission });
}

/** GET /submissions: the user's own news and its review status. */
async function mySubmissions(req, res) {
  res.json({ submissions: await store.list("submissions", { userId: req.user.id }) });
}

/** GET /wallet: the user's balance, earnings and withdrawal requests. */
async function getWallet(req, res) {
  res.json(await wallet.walletFor("user", req.user));
}

/** POST /wallet/withdraw { amount }: ask the admin to pay out part of the balance. */
async function withdraw(req, res) {
  const result = await wallet.requestWithdrawal("user", req.user, req.body?.amount);
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.status(201).json(result);
}

async function getProfileRequest(req, res) {
  const [request, zone] = await Promise.all([
    getLatestProfileRequest("user", req.user.id),
    store.findOne("zones", { id: req.user.zoneId || "" }),
  ]);
  const p = req.user.kyc?.personal || {};
  const b = req.user.kyc?.bank || {};
  const d = req.user.kyc?.documents || {};
  res.json({
    request,
    profile: {
      name: req.user.name || "",
      phone: req.user.phone || "",
      zoneId: req.user.zoneId || "",
      zoneName: zone?.name || "",
      kycStatus: req.user.kycStatus || "not_submitted",
      fullName: p.fullName || req.user.name || "",
      dob: p.dob || "",
      email: p.email || "",
      address: p.address || "",
      city: p.city || "",
      state: p.state || "",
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
  const result = await submitProfileUpdate("user", req.user, req);
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.status(201).json(result);
}

async function logout(req, res) {
  await store.update("users", req.user.id, { sessionHash: "" });
  res.json({ ok: true });
}

module.exports = {
  sendOtp,
  verifyOtp,
  requireUser,
  getMe,
  logout,
  setZone,
  submitKyc,
  submitNews,
  mySubmissions,
  getWallet,
  withdraw,
  getProfileRequest,
  requestProfileUpdate,
  publicUser,
};
