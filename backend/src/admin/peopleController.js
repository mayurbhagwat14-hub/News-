// Admin view of users and reporters: full details, KYC review, zone, block / unblock.
const store = require("../shared/store");
const { documentPath } = require("../shared/kyc");
const { findActiveZone } = require("../shared/zoneGeo");
const { publicReporter } = require("../reporter/reporterController");
const { publicUser } = require("../user/userAuthController");
const { reviewProfileRequest } = require("../shared/profileUpdate");
const { text } = require("../shared/validate");

const KINDS = {
  users: { toPublic: publicUser, statuses: ["active", "blocked"] },
  reporters: { toPublic: publicReporter, statuses: ["approved", "blocked", "pending"] },
};

function kindOf(req, res) {
  const kind = KINDS[req.params.kind];
  if (!kind) res.status(404).json({ error: "Unknown list" });
  return kind;
}

/** GET /api/admin/users: users with zone, KYC status and how much news they sent. */
async function listUsers(req, res) {
  const [users, submissions] = await Promise.all([store.list("users"), store.list("submissions", { source: "user" })]);
  res.json({
    users: users.map((u) => ({
      ...publicUser(u),
      newsCount: submissions.filter((s) => s.userId === u.id).length,
    })),
  });
}

/** GET /api/admin/people/:kind/:id: one user or reporter with full KYC (admin only). */
async function getPerson(req, res) {
  const kind = kindOf(req, res);
  if (!kind) return;
  const person = await store.findOne(req.params.kind, { id: req.params.id });
  if (!person) return res.status(404).json({ error: "Not found" });
  const ownerKey = req.params.kind === "users" ? "userId" : "reporterId";
  const submissions = await store.list("submissions", { [ownerKey]: person.id });
  res.json({ person: { ...kind.toPublic(person), kyc: person.kyc || null }, submissions });
}

/** PUT /api/admin/people/:kind/:id/kyc { action: verify | reject, note } */
async function reviewKyc(req, res) {
  if (!kindOf(req, res)) return;
  const action = req.body?.action;
  if (!["verify", "reject"].includes(action)) return res.status(400).json({ error: "Action must be verify or reject" });
  const note = text(req.body?.note, 300);
  if (action === "reject" && !note) return res.status(400).json({ error: "Write the reason for rejection" });

  const person = await store.findOne(req.params.kind, { id: req.params.id });
  if (!person) return res.status(404).json({ error: "Not found" });
  if (!person.kyc) return res.status(409).json({ error: "KYC has not been submitted yet" });

  const updated = await store.update(req.params.kind, person.id, {
    kycStatus: action === "verify" ? "verified" : "rejected",
    kycNote: action === "verify" ? "" : note,
  });
  res.json({ person: KINDS[req.params.kind].toPublic(updated) });
}

/** PUT /api/admin/people/:kind/:id/status { status } */
async function setStatus(req, res) {
  const kind = kindOf(req, res);
  if (!kind) return;
  const status = req.body?.status;
  if (!kind.statuses.includes(status)) return res.status(400).json({ error: `Status must be ${kind.statuses.join(" or ")}` });
  const person = await store.findOne(req.params.kind, { id: req.params.id });
  if (!person) return res.status(404).json({ error: "Not found" });
  if (req.params.kind === "reporters" && status === "approved" && person.kycStatus !== "verified") {
    return res.status(409).json({ error: "Verify this reporter's KYC before approving the Reporter ID" });
  }
  const patch = { status };
  if (status === "blocked") patch.sessionHash = ""; // log them out
  res.json({ person: kind.toPublic(await store.update(req.params.kind, person.id, patch)) });
}

/** PUT /api/admin/people/:kind/:id/zone { zoneId } */
async function setZone(req, res) {
  const kind = kindOf(req, res);
  if (!kind) return;
  const zone = await findActiveZone(req.body?.zoneId);
  if (!zone) return res.status(400).json({ error: "Select an active zone" });
  const updated = await store.update(req.params.kind, req.params.id, { zoneId: zone.id });
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json({ person: kind.toPublic(updated) });
}

/** GET /api/admin/kyc-files/:name: a KYC document image, admin only. */
function getKycFile(req, res) {
  const file = documentPath(req.params.name);
  if (!file) return res.status(404).json({ error: "Document not found" });
  res.set("Cache-Control", "private, no-store");
  res.sendFile(file);
}

async function listProfileRequests(req, res) {
  const { status } = req.query;
  const query = status && status !== "all" ? { status } : {};
  const requests = await store.list("profileRequests", query);
  res.json({ requests });
}

async function handleProfileRequestReview(req, res) {
  const result = await reviewProfileRequest(req.params.id, req.body?.action, req.body?.note);
  if (result.error) return res.status(result.status).json({ error: result.error });
  res.json(result);
}

module.exports = { listUsers, getPerson, reviewKyc, setStatus, setZone, getKycFile, listProfileRequests, handleProfileRequestReview };
