const { isMongoReady } = require("../config/database");
const { readDb, writeDb } = require("./db");
const Article = require("../models/Article");
const Language = require("../models/Language");
const Notification = require("../models/Notification");
const Bookmark = require("../models/Bookmark");

async function getAllState() {
  if (isMongoReady()) {
    const jsonSeed = readDb();
    const [articles, languages, notifications, bookmarks] = await Promise.all([
      Article.find().lean(),
      Language.find().lean(),
      Notification.find().lean(),
      Bookmark.find().lean(),
    ]);

    return {
      mainCategories: jsonSeed.mainCategories,
      filterTabs: jsonSeed.filterTabs,
      articles,
      languages,
      notifications: notifications.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      ),
      bookmarkedIds: bookmarks.map((b) => b.articleId),
    };
  }

  return readDb();
}

async function incrementArticleViews(id) {
  if (isMongoReady()) {
    return Article.findOneAndUpdate(
      { id },
      { $inc: { views: 1 } },
      { new: true }
    ).lean();
  }

  const db = readDb();
  const article = db.articles.find((a) => a.id === id);
  if (!article) return null;
  article.views = (article.views || 0) + 1;
  writeDb(db);
  return article;
}

const COUNT_FIELDS = ["likes", "commentCount", "shareCount", "views"];

/** Add `delta` to one of an article's counters (never below 0). Returns the article, or null if missing. */
async function bumpArticleCount(id, field, delta) {
  if (!COUNT_FIELDS.includes(field)) throw new Error(`Unknown counter: ${field}`);
  if (isMongoReady()) {
    const filter = delta < 0 ? { id, [field]: { $gte: -delta } } : { id };
    const updated = await Article.findOneAndUpdate(filter, { $inc: { [field]: delta } }, { returnDocument: "after" }).lean();
    if (updated || delta >= 0) return updated;
    // Fewer left than asked to remove: set to 0.
    return Article.findOneAndUpdate({ id }, { $set: { [field]: 0 } }, { returnDocument: "after" }).lean();
  }

  const db = readDb();
  const article = db.articles.find((a) => a.id === id);
  if (!article) return null;
  article[field] = Math.max(0, (article[field] || 0) + delta);
  writeDb(db);
  return article;
}

async function toggleBookmark(articleId) {
  if (isMongoReady()) {
    const exists = await Article.exists({ id: articleId });
    if (!exists) return null;

    const existing = await Bookmark.findOne({ articleId });
    let isBookmarked;
    if (existing) {
      await Bookmark.deleteOne({ articleId });
      isBookmarked = false;
    } else {
      await Bookmark.create({ articleId });
      isBookmarked = true;
    }
    const bookmarksCount = await Bookmark.countDocuments();
    return { articleId, isBookmarked, bookmarksCount };
  }

  const db = readDb();
  const exists = db.articles.some((a) => a.id === articleId);
  if (!exists) return null;

  const set = new Set(db.bookmarkedIds || []);
  if (set.has(articleId)) set.delete(articleId);
  else set.add(articleId);

  db.bookmarkedIds = Array.from(set);
  writeDb(db);
  return {
    articleId,
    isBookmarked: set.has(articleId),
    bookmarksCount: set.size,
  };
}

async function markNotificationRead(id) {
  if (isMongoReady()) {
    const notif = await Notification.findOneAndUpdate(
      { id },
      { $set: { read: true } },
      { new: true }
    ).lean();
    if (!notif) return null;
    const unreadCount = await Notification.countDocuments({ read: false });
    return { notification: notif, unreadCount };
  }

  const db = readDb();
  const notif = db.notifications.find((n) => n.id === id);
  if (!notif) return null;
  notif.read = true;
  writeDb(db);
  const unreadCount = db.notifications.filter((n) => !n.read).length;
  return { notification: notif, unreadCount };
}

async function toggleLanguage(code, explicitEnabled) {
  if (isMongoReady()) {
    const lang = await Language.findOne({ code });
    if (!lang) return null;
    lang.enabled =
      typeof explicitEnabled === "boolean" ? explicitEnabled : !lang.enabled;
    await lang.save();
    const enabledCount = await Language.countDocuments({ enabled: true });
    return { language: lang.toObject(), enabledCount };
  }

  const db = readDb();
  const idx = (db.languages || []).findIndex((l) => l.code === code);
  if (idx === -1) return null;
  db.languages[idx].enabled =
    typeof explicitEnabled === "boolean"
      ? explicitEnabled
      : !db.languages[idx].enabled;
  writeDb(db);
  return {
    language: db.languages[idx],
    enabledCount: db.languages.filter((l) => l.enabled).length,
  };
}

async function createArticle(newArticle) {
  if (isMongoReady()) {
    const created = await Article.create(newArticle);
    if (newArticle.isBreaking) {
      await Notification.create({
        id: `notif-${Date.now()}`,
        title: `Breaking: ${newArticle.title}`,
        articleId: newArticle.id,
        createdAt: newArticle.publishedAt,
        read: false,
      });
    }
    return created.toObject();
  }

  const db = readDb();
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
  return newArticle;
}

async function updateArticle(id, updates) {
  if (isMongoReady()) {
    const updated = await Article.findOneAndUpdate(
      { id },
      { $set: updates },
      { new: true }
    ).lean();
    return updated;
  }

  const db = readDb();
  const idx = db.articles.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  db.articles[idx] = { ...db.articles[idx], ...updates };
  writeDb(db);
  return db.articles[idx];
}

async function deleteArticle(id) {
  if (isMongoReady()) {
    const res = await Article.deleteOne({ id });
    if (res.deletedCount === 0) return false;
    await Promise.all([
      Bookmark.deleteMany({ articleId: id }),
      Notification.deleteMany({ articleId: id }),
    ]);
    return true;
  }

  const db = readDb();
  const exists = db.articles.some((a) => a.id === id);
  if (!exists) return false;
  db.articles = db.articles.filter((a) => a.id !== id);
  db.bookmarkedIds = (db.bookmarkedIds || []).filter((bid) => bid !== id);
  db.notifications = (db.notifications || []).filter((n) => n.articleId !== id);
  writeDb(db);
  return true;
}

async function createNotification({ title, articleId }) {
  const state = await getAllState();
  const targetArticle = articleId
    ? state.articles.find((a) => a.id === articleId)
    : state.articles[0];

  if (!targetArticle) return null;

  const notification = {
    id: `notif-${Date.now()}`,
    title,
    articleId: targetArticle.id,
    createdAt: new Date().toISOString(),
    read: false,
  };

  if (isMongoReady()) {
    const created = await Notification.create(notification);
    return created.toObject();
  }

  const db = readDb();
  db.notifications.unshift(notification);
  writeDb(db);
  return notification;
}

module.exports = {
  getAllState,
  incrementArticleViews,
  toggleBookmark,
  bumpArticleCount,
  markNotificationRead,
  toggleLanguage,
  createArticle,
  updateArticle,
  deleteArticle,
  createNotification,
};
