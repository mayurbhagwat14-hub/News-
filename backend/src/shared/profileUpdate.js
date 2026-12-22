const store = require("./store");
const { text } = require("./validate");
const { readKyc, discardUploads } = require("./kyc");
const { findActiveZone } = require("./zoneGeo");

const OWNER_COLLECTION = { user: "users", reporter: "reporters" };

async function getLatestProfileRequest(ownerType, ownerId) {
  return store.findOne("profileRequests", { ownerType, ownerId });
}

async function submitProfileUpdate(ownerType, owner, req) {
  const existingPending = await store.findOne("profileRequests", {
    ownerType,
    ownerId: owner.id,
    status: "pending",
  });
  if (existingPending) {
    discardUploads(req);
    return { status: 409, error: "You already have a profile update request waiting for admin approval" };
  }

  const body = req.body || {};
  const name = text(body.name, 80) || owner.name;
  if (!name) {
    discardUploads(req);
    return { status: 400, error: "Name is required" };
  }

  let zoneId = owner.zoneId || "";
  if (body.zoneId) {
    const zone = await findActiveZone(body.zoneId);
    if (!zone) {
      discardUploads(req);
      return { status: 400, error: "Selected zone is not active" };
    }
    zoneId = zone.id;
  }

  // Validate KYC fields if provided; reuse existing documents when user didn't upload new files
  const existingDocs = owner.kyc?.documents || {};
  const { kyc: parsedKyc, error } = readKyc(req, { fallbackName: name });

  let nextKyc = owner.kyc || null;
  if (!error) {
    nextKyc = parsedKyc;
  } else if (owner.kyc) {
    // Allow partial/text-only edits when documents were already uploaded previously
    const p = owner.kyc.personal || {};
    const b = owner.kyc.bank || {};
    const d = owner.kyc.documents || {};
    nextKyc = {
      personal: {
        fullName: text(body.fullName, 80) || name || p.fullName || "",
        dob: text(body.dob, 10) || p.dob || "",
        email: text(body.email, 120).toLowerCase() || p.email || "",
        address: text(body.address, 250) || p.address || "",
        city: text(body.city, 60) || p.city || "",
        state: text(body.state, 60) || p.state || "",
        pincode: text(body.pincode, 6) || p.pincode || "",
      },
      documents: {
        aadhaarNumber: text(body.aadhaarNumber, 12).replace(/\D/g, "") || d.aadhaarNumber || "",
        panNumber: text(body.panNumber, 10).toUpperCase() || d.panNumber || "",
        aadhaarFront: existingDocs.aadhaarFront || "",
        aadhaarBack: existingDocs.aadhaarBack || "",
        panPhoto: existingDocs.panPhoto || "",
      },
      bank: {
        accountHolderName: text(body.accountHolderName, 80) || b.accountHolderName || "",
        accountNumber: text(body.accountNumber, 20).replace(/\D/g, "") || b.accountNumber || "",
        ifscCode: text(body.ifscCode, 11).toUpperCase() || b.ifscCode || "",
        bankName: text(body.bankName, 80) || b.bankName || "",
        accountType: ["savings", "current"].includes(body.accountType)
          ? body.accountType
          : b.accountType || "savings",
      },
    };
  } else {
    return { status: 400, error };
  }

  const changes = {
    name,
    zoneId,
    state: nextKyc?.personal?.state || owner.state || "",
    district: nextKyc?.personal?.city || owner.district || "",
    email: nextKyc?.personal?.email || owner.email || "",
    kyc: nextKyc,
  };

  const request = await store.insert("profileRequests", {
    ownerType,
    ownerId: owner.id,
    ownerName: owner.name || name,
    status: "pending",
    changes,
    adminNote: "",
    reviewedAt: "",
  });

  return { request };
}

async function reviewProfileRequest(id, action, rawNote) {
  if (!["approve", "reject"].includes(action)) {
    return { status: 400, error: "Action must be approve or reject" };
  }
  const reqDoc = await store.findOne("profileRequests", { id });
  if (!reqDoc) return { status: 404, error: "Profile update request not found" };
  if (reqDoc.status !== "pending") {
    return { status: 409, error: `Request is already ${reqDoc.status}` };
  }

  const note = text(rawNote, 300);
  if (action === "reject" && !note) {
    return { status: 400, error: "Please enter a reason for rejection" };
  }

  const collection = OWNER_COLLECTION[reqDoc.ownerType];
  if (!collection) return { status: 400, error: "Invalid owner type" };

  if (action === "approve") {
    const c = reqDoc.changes || {};
    const patch = {
      name: c.name,
      zoneId: c.zoneId,
    };
    if (reqDoc.ownerType === "reporter") {
      patch.email = c.email || "";
      patch.state = c.state || "";
      patch.district = c.district || "";
    }
    if (c.kyc) {
      patch.kyc = c.kyc;
      patch.kycStatus = "verified";
      patch.kycNote = "";
    }
    await store.update(collection, reqDoc.ownerId, patch);
  }

  const updated = await store.update("profileRequests", reqDoc.id, {
    status: action === "approve" ? "approved" : "rejected",
    adminNote: action === "reject" ? note : "",
    reviewedAt: new Date().toISOString(),
  });

  return { request: updated };
}

module.exports = {
  getLatestProfileRequest,
  submitProfileUpdate,
  reviewProfileRequest,
};
