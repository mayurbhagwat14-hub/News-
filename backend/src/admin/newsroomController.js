const store = require("../shared/store");
const dataService = require("../shared/dataService");
const { publicReporter } = require("../reporter/reporterController");
const { FILTER_TABS } = require("../shared/db");
const { text, isSafeUrl } = require("../shared/validate");

async function getNewsroom(req, res) {
  const [reporters, submissions, payments, epapers, messages] = await Promise.all(
    ["reporters", "submissions", "payments", "epapers", "messages"].map((n) => store.list(n))
  );
  res.json({
    reporters: reporters.map(publicReporter),
    submissions,
    payments,
    epapers,
    messages,
  });
}

async function setReporterStatus(req, res) {
  const status = req.body?.status;
  if (!["approved", "blocked"].includes(status)) {
    return res.status(400).json({ error: "Status must be approved or blocked" });
  }
  const reporter = await store.update("reporters", req.params.id, { status });
  if (!reporter) return res.status(404).json({ error: "Reporter not found" });
  res.json({ reporter: publicReporter(reporter) });
}

async function reviewSubmission(req, res) {
  const action = req.body?.action;
  if (!["approve", "reject"].includes(action)) {
    return res.status(400).json({ error: "Action must be approve or reject" });
  }
  const sub = await store.findOne("submissions", { id: req.params.id });
  if (!sub) return res.status(404).json({ error: "Submission not found" });
  if (sub.status !== "pending") {
    return res.status(409).json({ error: `Submission is already ${sub.status}` });
  }

  if (action === "reject") {
    const updated = await store.update("submissions", sub.id, {
      status: "rejected",
      adminNote: text(req.body?.note, 300),
    });
    return res.json({ submission: updated });
  }

  const reporter = await store.findOne("reporters", { id: sub.reporterId });
  const label = FILTER_TABS.find((t) => t.id === sub.filterCategory)?.label || "News";
  const article = await dataService.createArticle({
    id: `art-${Date.now()}`,
    title: sub.title,
    description: sub.description,
    mainCategory: "news",
    filterCategory: sub.filterCategory,
    categoryLabel: label,
    contentType: sub.contentType,
    imageUrl: sub.imageUrl || "/images/news/global-summit.svg",
    videoUrl: sub.videoUrl,
    hasVideo: Boolean(sub.videoUrl),
    publishedAt: new Date().toISOString(),
    author: reporter?.name || "Reporter",
    reporterId: sub.reporterId,
    language: sub.language,
    state: sub.state,
    district: sub.district,
    city: sub.district,
    location: [sub.district, sub.state].filter(Boolean).join(", "),
    isFeatured: false,
    isBreaking: false,
    isTopHeadline: true,
    isTrending: false,
    engagementCount: 0,
    views: 0,
    likes: 0,
  });
  const updated = await store.update("submissions", sub.id, {
    status: "approved",
    articleId: article.id,
  });
  res.json({ submission: updated, article });
}

async function addPayment(req, res) {
  const reporterId = text(req.body?.reporterId, 20);
  const amount = Number(req.body?.amount);
  if (!(await store.findOne("reporters", { id: reporterId }))) {
    return res.status(404).json({ error: "Reporter not found" });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: "Amount must be more than 0" });
  }
  const payment = await store.insert("payments", {
    reporterId,
    amount,
    note: text(req.body?.note, 200),
    status: req.body?.status === "paid" ? "paid" : "pending",
  });
  res.status(201).json({ payment });
}

async function markPaymentPaid(req, res) {
  const payment = await store.update("payments", req.params.id, { status: "paid" });
  if (!payment) return res.status(404).json({ error: "Payment not found" });
  res.json({ payment });
}

async function addEpaper(req, res) {
  const title = text(req.body?.title, 120);
  const date = text(req.body?.date, 10);
  const pdfUrl = text(req.body?.pdfUrl, 1000);
  if (!title || !date || !isSafeUrl(pdfUrl)) {
    return res.status(400).json({ error: "Title, date and an http(s) PDF link are required" });
  }
  res.status(201).json({ epaper: await store.insert("epapers", { title, date, pdfUrl }) });
}

async function deleteEpaper(req, res) {
  if (!(await store.remove("epapers", req.params.id))) {
    return res.status(404).json({ error: "E-paper not found" });
  }
  res.json({ success: true });
}

module.exports = {
  getNewsroom,
  setReporterStatus,
  reviewSubmission,
  addPayment,
  markPaymentPaid,
  addEpaper,
  deleteEpaper,
};
