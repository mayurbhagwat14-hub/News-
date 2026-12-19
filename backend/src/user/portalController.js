const store = require("../shared/store");
const { text } = require("../shared/validate");

async function getEpapers(req, res) {
  const epapers = await store.list("epapers");
  res.json({ epapers: epapers.sort((a, b) => b.date.localeCompare(a.date)) });
}

async function sendContactMessage(req, res) {
  const name = text(req.body?.name, 80);
  const contact = text(req.body?.contact, 120);
  const message = text(req.body?.message, 2000);
  if (!name || !contact || !message) {
    return res.status(400).json({ error: "Name, mobile/email and message are required" });
  }
  await store.insert("messages", { name, contact, message });
  res.status(201).json({ success: true });
}

module.exports = { getEpapers, sendContactMessage };
