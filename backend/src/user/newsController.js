const {
  MAIN_CATEGORIES,
  FILTER_TABS,
  ARTICLES,
  NOTIFICATIONS,
  bookmarkedIds,
} = require("./newsStore");

function formatArticle(article) {
  return {
    ...article,
    isBookmarked: bookmarkedIds.has(article.id),
  };
}

function getCategories(req, res) {
  res.json({
    mainCategories: MAIN_CATEGORIES,
    filterTabs: FILTER_TABS,
  });
}

function getHomeFeed(req, res) {
  const { category = "news", filter = "top-news", location } = req.query;

  let filtered = ARTICLES.slice();

  if (category && category !== "news") {
    filtered = filtered.filter((a) => a.mainCategory === category);
  }

  if (filter && filter !== "top-news") {
    filtered = filtered.filter((a) => a.filterCategory === filter);
  }

  if (location) {
    const loc = String(location).toLowerCase();
    const locMatches = filtered.filter((a) =>
      a.location.toLowerCase().includes(loc)
    );
    if (locMatches.length > 0) {
      filtered = locMatches;
    }
  }

  const featured = filtered.filter((a) => a.isFeatured);
  const breaking = filtered.find((a) => a.isBreaking) || ARTICLES.find((a) => a.isBreaking) || null;
  const topHeadlines = filtered.filter((a) => a.isTopHeadline);
  const trending = filtered
    .filter((a) => a.isTrending)
    .sort((a, b) => b.views - a.views);

  res.json({
    breaking: breaking ? formatArticle(breaking) : null,
    featured: (featured.length > 0 ? featured : filtered.slice(0, 3)).map(formatArticle),
    topHeadlines: (topHeadlines.length > 0 ? topHeadlines : filtered.slice(0, 4)).map(formatArticle),
    trending: (trending.length > 0 ? trending : filtered.slice(0, 4)).map(formatArticle),
    total: filtered.length,
  });
}

function getNewsList(req, res) {
  const {
    type,
    category,
    filter,
    q,
    page = "1",
    limit = "10",
  } = req.query;

  let items = ARTICLES.slice();

  if (type === "headlines") {
    items = items.filter((a) => a.isTopHeadline);
  } else if (type === "trending") {
    items = items.filter((a) => a.isTrending).sort((a, b) => b.views - a.views);
  } else if (type === "shorts") {
    items = items.slice().sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  } else if (type === "for-you") {
    items = items.filter((a) => bookmarkedIds.has(a.id) || a.isTrending);
  }

  if (category && category !== "news") {
    items = items.filter((a) => a.mainCategory === category);
  }

  if (filter && filter !== "top-news") {
    items = items.filter((a) => a.filterCategory === filter);
  }

  if (q) {
    const query = String(q).trim().toLowerCase();
    items = items.filter(
      (a) =>
        a.title.toLowerCase().includes(query) ||
        a.description.toLowerCase().includes(query) ||
        a.categoryLabel.toLowerCase().includes(query) ||
        a.location.toLowerCase().includes(query)
    );
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 10));
  const start = (pageNum - 1) * limitNum;
  const paginated = items.slice(start, start + limitNum);

  res.json({
    articles: paginated.map(formatArticle),
    page: pageNum,
    limit: limitNum,
    total: items.length,
    hasMore: start + limitNum < items.length,
  });
}

function getArticleById(req, res) {
  const article = ARTICLES.find((a) => a.id === req.params.id);
  if (!article) {
    return res.status(404).json({ error: "Article not found" });
  }
  res.json({ article: formatArticle(article) });
}

function getBookmarks(req, res) {
  const saved = ARTICLES.filter((a) => bookmarkedIds.has(a.id)).map(formatArticle);
  res.json({ articles: saved, total: saved.length });
}

function toggleBookmark(req, res) {
  const { id } = req.params;
  const exists = ARTICLES.some((a) => a.id === id);
  if (!exists) {
    return res.status(404).json({ error: "Article not found" });
  }

  if (bookmarkedIds.has(id)) {
    bookmarkedIds.delete(id);
  } else {
    bookmarkedIds.add(id);
  }

  res.json({
    articleId: id,
    isBookmarked: bookmarkedIds.has(id),
    bookmarksCount: bookmarkedIds.size,
  });
}

function getNotifications(req, res) {
  const unreadCount = NOTIFICATIONS.filter((n) => !n.read).length;
  res.json({
    unreadCount,
    notifications: NOTIFICATIONS,
  });
}

function markNotificationRead(req, res) {
  const notif = NOTIFICATIONS.find((n) => n.id === req.params.id);
  if (!notif) {
    return res.status(404).json({ error: "Notification not found" });
  }
  notif.read = true;
  const unreadCount = NOTIFICATIONS.filter((n) => !n.read).length;
  res.json({ notification: notif, unreadCount });
}

module.exports = {
  getCategories,
  getHomeFeed,
  getNewsList,
  getArticleById,
  getBookmarks,
  toggleBookmark,
  getNotifications,
  markNotificationRead,
};
