const mongoose = require("mongoose");

function define(name, fields) {
  const schema = new mongoose.Schema(
    { id: { type: String, required: true, unique: true, index: true }, createdAt: String, ...fields },
    { versionKey: false }
  );
  return mongoose.model(name, schema);
}

// One-time KYC shared by users and reporters (see shared/kyc.js).
const kycFields = {
  kyc: mongoose.Schema.Types.Mixed,
  kycStatus: { type: String, default: "not_submitted" }, // not_submitted | pending | verified | rejected
  kycNote: String,
  zoneId: { type: String, index: true },
};

module.exports = {
  zones: define("Zone", {
    name: { type: String, index: true },
    country: { type: String, default: "India" },
    serviceLocation: String,
    unit: { type: String, default: "kilometer" },
    coordinates: [{ _id: false, latitude: Number, longitude: Number }],
    isActive: { type: Boolean, default: true, index: true },
  }),
  users: define("User", {
    name: String,
    phone: { type: String, index: true },
    sessionHash: String,
    status: { type: String, default: "active" }, // active | blocked
    ...kycFields,
  }),
  reporters: define("Reporter", {
    name: String,
    phone: { type: String, index: true },
    email: String,
    state: String,
    district: String,
    passwordHash: String,
    sessionHash: String,
    status: { type: String, default: "pending" },
    ...kycFields,
  }),
  submissions: define("Submission", {
    source: { type: String, default: "reporter" }, // reporter | user
    reporterId: { type: String, index: true },
    userId: { type: String, index: true },
    zoneId: { type: String, index: true },
    title: String,
    description: String,
    contentType: String,
    filterCategory: String,
    priority: String,
    summary: String,
    tags: [String],
    place: String,
    locality: String,
    pincode: String,
    eventDate: String,
    eventTime: String,
    newsSource: String, // eyewitness | official | police | ... (who the news came from)
    sourceName: String,
    imageCaption: String,
    declared: Boolean,
    language: String,
    state: String,
    district: String,
    imageUrl: String,
    videoUrl: String,
    status: { type: String, default: "pending" },
    adminNote: String,
    articleId: String,
  }),
  payments: define("Payment", {
    reporterId: { type: String, index: true },
    amount: Number,
    note: String,
    status: String,
  }),
  epapers: define("Epaper", { title: String, date: String, pdfUrl: String }),
  messages: define("ContactMessage", { name: String, contact: String, message: String }),
};
