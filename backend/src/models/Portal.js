const mongoose = require("mongoose");

function define(name, fields) {
  const schema = new mongoose.Schema(
    { id: { type: String, required: true, unique: true, index: true }, createdAt: String, ...fields },
    { versionKey: false }
  );
  return mongoose.model(name, schema);
}

module.exports = {
  reporters: define("Reporter", {
    name: String,
    phone: { type: String, index: true },
    email: String,
    state: String,
    district: String,
    passwordHash: String,
    sessionHash: String,
    status: { type: String, default: "pending" },
  }),
  submissions: define("Submission", {
    reporterId: { type: String, index: true },
    title: String,
    description: String,
    contentType: String,
    filterCategory: String,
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
