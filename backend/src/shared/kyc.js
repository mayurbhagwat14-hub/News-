// One-time KYC (personal details, Aadhaar, PAN, bank account) for reporters and users.
// Same fields as the restaurant / delivery-partner onboarding: documents are uploaded
// as images, kept outside the public folder, and shown only to the admin.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const { text } = require("./validate");

const UPLOAD_DIR = path.join(__dirname, "../../uploads/kyc");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const IMAGE_TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "application/pdf": ".pdf" };

const DOCUMENTS = [
  { field: "profilePhoto", label: "Profile photo" },
  { field: "aadhaarFront", label: "Aadhaar card front photo" },
  { field: "aadhaarBack", label: "Aadhaar card back photo" },
  { field: "panImage", label: "PAN card photo" },
  { field: "bankProof", label: "Cancelled cheque / passbook photo" },
];

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${IMAGE_TYPES[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: DOCUMENTS.length },
  fileFilter: (req, file, cb) => {
    if (!IMAGE_TYPES[file.mimetype]) {
      return cb(Object.assign(new Error("Documents must be JPG, PNG, WEBP or PDF"), { status: 400 }));
    }
    cb(null, true);
  },
});

/** Express middleware: accepts the KYC document fields, turns multer errors into 400s. */
function kycUpload(req, res, next) {
  upload.fields(DOCUMENTS.map(({ field }) => ({ name: field, maxCount: 1 })))(req, res, (err) => {
    if (!err) return next();
    const message = err.code === "LIMIT_FILE_SIZE" ? "Each document must be under 5 MB" : err.message;
    res.status(400).json({ error: message });
  });
}

/** Delete files multer saved for a request that failed validation. */
function discardUploads(req) {
  for (const list of Object.values(req.files || {})) {
    for (const file of list) fs.rm(file.path, { force: true }, () => {});
  }
}

const RULES = {
  name: /^[A-Za-z .]{2,80}$/,
  aadhaar: /^\d{12}$/,
  pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  ifsc: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  account: /^\d{9,18}$/,
  pincode: /^\d{6}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
};

/**
 * Build the KYC record from a multipart request.
 * Returns { kyc } or { error } (and then removes the uploaded files).
 */
function readKyc(req, { fallbackName = "" } = {}) {
  const b = req.body || {};
  const digits = (v, max) => text(v, max * 2).replace(/\D/g, "").slice(0, max);
  const upper = (v, max) => text(v, max * 2).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, max);

  const kyc = {
    personal: {
      fullName: text(b.fullName, 80) || fallbackName,
      email: text(b.email, 120).toLowerCase(),
      dob: text(b.dob, 10),
      gender: ["male", "female", "other"].includes(b.gender) ? b.gender : "",
      address: text(b.address, 300),
      city: text(b.city, 60),
      state: text(b.state, 60),
      pincode: digits(b.pincode, 6),
    },
    aadhaar: { number: digits(b.aadhaarNumber, 12) },
    pan: { number: upper(b.panNumber, 10), nameOnPan: text(b.nameOnPan, 80) },
    bank: {
      accountHolderName: text(b.accountHolderName, 80),
      accountNumber: digits(b.accountNumber, 18),
      ifscCode: upper(b.ifscCode, 11),
      bankName: text(b.bankName, 80),
      accountType: b.accountType === "current" ? "current" : "savings",
    },
    documents: {},
    submittedAt: new Date().toISOString(),
  };
  for (const { field } of DOCUMENTS) {
    const file = req.files?.[field]?.[0];
    if (file) kyc.documents[field] = path.basename(file.path);
  }

  const { personal, aadhaar, pan, bank } = kyc;
  const age = personal.dob ? (Date.now() - new Date(personal.dob)) / (365.25 * 24 * 3600 * 1000) : NaN;
  const checks = [
    [RULES.name.test(personal.fullName), "Enter your full name (letters only)"],
    [!personal.email || RULES.email.test(personal.email), "Enter a valid email address"],
    [age >= 18 && age < 100, "You must be at least 18 years old (check date of birth)"],
    [personal.address.length >= 5, "Enter your full address"],
    [personal.city && personal.state, "Enter your city and state"],
    [RULES.pincode.test(personal.pincode), "Pincode must be 6 digits"],
    [RULES.aadhaar.test(aadhaar.number), "Aadhaar number must be 12 digits"],
    [RULES.pan.test(pan.number), "Enter a valid PAN number (e.g. ABCDE1234F)"],
    [RULES.name.test(pan.nameOnPan), "Enter the name exactly as on the PAN card"],
    [RULES.name.test(bank.accountHolderName), "Enter the account holder name (letters only)"],
    [RULES.account.test(bank.accountNumber), "Bank account number must be 9 to 18 digits"],
    [digits(b.confirmAccountNumber, 18) === bank.accountNumber, "Account numbers do not match"],
    [RULES.ifsc.test(bank.ifscCode), "Enter a valid 11-character IFSC code (e.g. SBIN0001234)"],
    [bank.bankName.length >= 2, "Enter your bank name"],
    ...DOCUMENTS.map(({ field, label }) => [kyc.documents[field], `${label} is required`]),
  ];
  const failed = checks.find(([ok]) => !ok);
  if (failed) {
    discardUploads(req);
    return { error: failed[1] };
  }
  return { kyc };
}

/** KYC summary that is safe to show back to its owner: numbers masked, no files. */
function maskedKyc(kyc) {
  if (!kyc) return null;
  const last4 = (v) => (v ? `XXXX${String(v).slice(-4)}` : "");
  return {
    fullName: kyc.personal?.fullName,
    aadhaar: last4(kyc.aadhaar?.number),
    pan: kyc.pan?.number ? `${kyc.pan.number.slice(0, 2)}XXXXXX${kyc.pan.number.slice(-2)}` : "",
    bankAccount: last4(kyc.bank?.accountNumber),
    bankName: kyc.bank?.bankName,
    submittedAt: kyc.submittedAt,
  };
}

/** Absolute path of a stored document, or null for anything that is not one. */
function documentPath(name) {
  const safe = path.basename(String(name || ""));
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/.test(safe)) return null;
  const full = path.join(UPLOAD_DIR, safe);
  return fs.existsSync(full) ? full : null;
}

module.exports = { kycUpload, readKyc, discardUploads, maskedKyc, documentPath, DOCUMENTS };
