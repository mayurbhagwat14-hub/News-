const { readDb, writeDb } = require("../shared/db");

function getDashboardStats(req, res) {
  const db = readDb();
  const articles = db.articles || [];
  const notifications = db.notifications || [];

  res.json({
    totalArticles: articles.length,
    featuredCount: articles.filter((a) => a.isFeatured).length,
    breakingCount: articles.filter((a) => a.isBreaking).length,
    topHeadlinesCount: articles.filter((a) => a.isTopHeadline).length,
    trendingCount: articles.filter((a) => a.isTrending).length,
    totalViews: articles.reduce((sum, a) => sum + (a.views || 0), 0),
    unreadNotifications: notifications.filter((n) => !n.read).length,
    bookmarksCount: (db.bookmarkedIds || []).length,
    enabledLanguagesCount: (db.languages || []).filter((l) => l.enabled).length,
    totalLanguagesCount: (db.languages || []).length,
  });
}

function getAdminLanguages(req, res) {
  const db = readDb();
  const articles = db.articles || [];
  const languages = (db.languages || []).map((lang) => ({
    ...lang,
    articleCount: articles.filter((a) => (a.language || "en") === lang.code).length,
  }));
  res.json({
    languages,
    enabledCount: languages.filter((l) => l.enabled).length,
    totalCount: languages.length,
  });
}

function toggleLanguage(req, res) {
  const { code } = req.params;
  const db = readDb();
  const idx = (db.languages || []).findIndex((l) => l.code === code);
  if (idx === -1) {
    return res.status(404).json({ error: "Language not found" });
  }

  const nextEnabled =
    typeof req.body?.enabled === "boolean"
      ? req.body.enabled
      : !db.languages[idx].enabled;

  db.languages[idx].enabled = nextEnabled;
  writeDb(db);

  res.json({
    language: db.languages[idx],
    enabledCount: db.languages.filter((l) => l.enabled).length,
  });
}

function listAdminArticles(req, res) {
  const db = readDb();
  const { category, state, city, q } = req.query;
  let items = (db.articles || []).slice();

  if (category && category !== "all") {
    items = items.filter((a) => a.mainCategory === category);
  }

  if (state && state !== "all") {
    const st = String(state).toLowerCase();
    items = items.filter((a) => String(a.state || "").toLowerCase().includes(st));
  }

  if (city && city !== "all") {
    const ct = String(city).toLowerCase();
    items = items.filter((a) => String(a.city || "").toLowerCase().includes(ct));
  }

  if (q) {
    const query = String(q).trim().toLowerCase();
    items = items.filter(
      (a) =>
        a.title.toLowerCase().includes(query) ||
        a.author.toLowerCase().includes(query) ||
        String(a.state || "").toLowerCase().includes(query) ||
        String(a.city || "").toLowerCase().includes(query) ||
        a.location.toLowerCase().includes(query)
    );
  }

  items.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  res.json({ articles: items, total: items.length });
}

function createArticle(req, res) {
  const {
    title,
    description,
    mainCategory = "news",
    filterCategory = "national",
    categoryLabel = "News",
    imageUrl = "/images/news/global-summit.svg",
    author = "News Desk",
    language = "en",
    state = "Delhi",
    city = "New Delhi",
    latitude = null,
    longitude = null,
    isFeatured = false,
    isBreaking = false,
    isTopHeadline = false,
    isTrending = false,
    hasVideo = false,
  } = req.body || {};

  if (!title || !String(title).trim()) {
    return res.status(400).json({ error: "Article title is required" });
  }
  if (!description || !String(description).trim()) {
    return res.status(400).json({ error: "Article description is required" });
  }

  const cleanCity = String(city || "").trim();
  const cleanState = String(state || "").trim();
  const location =
    req.body?.location ||
    [cleanCity, cleanState].filter(Boolean).join(", ") ||
    "New Delhi, Delhi";

  const db = readDb();
  const newArticle = {
    id: `art-${Date.now()}`,
    title: String(title).trim(),
    description: String(description).trim(),
    mainCategory,
    filterCategory,
    categoryLabel,
    imageUrl,
    publishedAt: new Date().toISOString(),
    author,
    language,
    location,
    state: cleanState || "Delhi",
    city: cleanCity || "New Delhi",
    latitude,
    longitude,
    isFeatured: Boolean(isFeatured),
    isBreaking: Boolean(isBreaking),
    isTopHeadline: Boolean(isTopHeadline),
    isTrending: Boolean(isTrending),
    hasVideo: Boolean(hasVideo),
    engagementCount: 0,
    views: 0,
  };

  db.articles.unshift(newArticle);

  if (newArticle.isBreaking) {
    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      title: `Breaking: ${newArticle.title}`,
      articleId: newArticle.id,
      createdAt: newArticle.publishedAt,
      read: false,
    });
  }

  writeDb(db);
  res.status(201).json({ article: newArticle });
}

function updateArticle(req, res) {
  const { id } = req.params;
  const db = readDb();
  const idx = db.articles.findIndex((a) => a.id === id);

  if (idx === -1) {
    return res.status(404).json({ error: "Article not found" });
  }

  const allowedFields = [
    "title",
    "description",
    "mainCategory",
    "filterCategory",
    "categoryLabel",
    "imageUrl",
    "author",
    "language",
    "state",
    "city",
    "latitude",
    "longitude",
    "location",
    "isFeatured",
    "isBreaking",
    "isTopHeadline",
    "isTrending",
    "hasVideo",
  ];

  const existing = db.articles[idx];
  const updated = { ...existing };

  for (const field of allowedFields) {
    if (req.body && req.body[field] !== undefined) {
      updated[field] = req.body[field];
    }
  }

  if (req.body?.city !== undefined || req.body?.state !== undefined) {
    updated.location = [updated.city, updated.state].filter(Boolean).join(", ");
  }

  db.articles[idx] = updated;
  writeDb(db);
  res.json({ article: updated });
}

function deleteArticle(req, res) {
  const { id } = req.params;
  const db = readDb();
  const exists = db.articles.some((a) => a.id === id);

  if (!exists) {
    return res.status(404).json({ error: "Article not found" });
  }

  db.articles = db.articles.filter((a) => a.id !== id);
  db.bookmarkedIds = (db.bookmarkedIds || []).filter((bid) => bid !== id);
  db.notifications = (db.notifications || []).filter((n) => n.articleId !== id);
  writeDb(db);

  res.json({ deletedId: id, success: true });
}

function broadcastNotification(req, res) {
  const { title, articleId } = req.body || {};
  if (!title || !String(title).trim()) {
    return res.status(400).json({ error: "Notification title is required" });
  }

  const db = readDb();
  const targetArticle = articleId
    ? db.articles.find((a) => a.id === articleId)
    : db.articles[0];

  if (!targetArticle) {
    return res.status(404).json({ error: "Target article not found" });
  }

  const notification = {
    id: `notif-${Date.now()}`,
    title: String(title).trim(),
    articleId: targetArticle.id,
    createdAt: new Date().toISOString(),
    read: false,
  };

  db.notifications.unshift(notification);
  writeDb(db);
  res.status(201).json({ notification });
}

module.exports = {
  getDashboardStats,
  getAdminLanguages,
  toggleLanguage,
  listAdminArticles,
  createArticle,
  updateArticle,
  deleteArticle,
  broadcastNotification,
};
