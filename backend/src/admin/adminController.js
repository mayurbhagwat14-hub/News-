const dataService = require("../shared/dataService");
const { detectZone, findActiveZone } = require("../shared/zoneGeo");
const { text, isSafeUrl } = require("../shared/validate");
const { forgetArticle } = require("./commentsController");

const SOCIAL_PLATFORMS = ["facebook", "instagram", "youtube", "x", "whatsapp", "telegram", "website"];

const MAX_IMAGES = 10;

/** Photos of a news: list of http(s) URLs, at most MAX_IMAGES. Returns { images } or { error }. */
function readImages(value) {
  if (value === undefined || value === null) return { images: [] };
  if (!Array.isArray(value)) return { error: "Photos must be a list" };
  if (value.length > MAX_IMAGES) return { error: `At most ${MAX_IMAGES} photos per news` };
  const images = value.map((url) => text(url, 1000)).filter(Boolean);
  if (images.some((url) => !isSafeUrl(url))) return { error: "Photo links must start with http:// or https://" };
  return { images };
}

/** Social media links of a news: [{ platform, url }], http(s) only, at most 10. Returns { links } or { error }. */
function readSocialLinks(value) {
  if (value === undefined || value === null) return { links: [] };
  if (!Array.isArray(value)) return { error: "Social links must be a list" };
  const links = [];
  for (const item of value.slice(0, 10)) {
    const url = text(item?.url, 500);
    if (!url) continue;
    if (!/^https?:\/\/\S+$/i.test(url)) return { error: `Social link must start with http:// or https:// (${url.slice(0, 40)})` };
    links.push({ platform: SOCIAL_PLATFORMS.includes(item?.platform) ? item.platform : "website", url });
  }
  return { links };
}

/** Zone for an article: the one the admin picked, else the zone its map point falls in. */
async function resolveArticleZone(zoneId, latitude, longitude) {
  if (zoneId === "") return "";
  const picked = zoneId && (await findActiveZone(zoneId));
  if (picked) return picked.id;
  return (await detectZone(latitude, longitude))?.id || "";
}

async function getDashboardStats(req, res, next) {
  try {
    const db = await dataService.getAllState();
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
  } catch (err) {
    next(err);
  }
}

async function getAdminLanguages(req, res, next) {
  try {
    const db = await dataService.getAllState();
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
  } catch (err) {
    next(err);
  }
}

async function toggleLanguage(req, res, next) {
  try {
    const result = await dataService.toggleLanguage(
      req.params.code,
      req.body?.enabled
    );
    if (!result) {
      return res.status(404).json({ error: "Language not found" });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function listAdminArticles(req, res, next) {
  try {
    const db = await dataService.getAllState();
    const { category, state, city, q, zoneId } = req.query;
    let items = (db.articles || []).slice();

    if (category && category !== "all") {
      items = items.filter((a) => a.mainCategory === category);
    }

    if (zoneId && zoneId !== "all") {
      items = items.filter((a) => (zoneId === "none" ? !a.zoneId : a.zoneId === zoneId));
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
  } catch (err) {
    next(err);
  }
}

async function createArticle(req, res, next) {
  try {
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
      videoUrl = "",
      contentType = "article",
      district = "",
      zoneId,
    } = req.body || {};
    const social = readSocialLinks(req.body?.socialLinks);
    if (social.error) return res.status(400).json({ error: social.error });
    const photos = readImages(req.body?.images);
    if (photos.error) return res.status(400).json({ error: photos.error });
    if ([imageUrl, videoUrl].some((url) => url && !isSafeUrl(String(url)))) {
      return res.status(400).json({ error: "Photo and video links must start with http:// or https://" });
    }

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

    const newArticle = {
      id: `art-${Date.now()}`,
      title: String(title).trim(),
      description: String(description).trim(),
      summary: text(req.body?.summary, 300),
      socialLinks: social.links,
      images: photos.images,
      mainCategory,
      filterCategory,
      categoryLabel,
      imageUrl: photos.images[0] || imageUrl,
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
      hasVideo: Boolean(hasVideo || videoUrl),
      videoUrl: String(videoUrl || "").trim(),
      contentType,
      district: String(district || "").trim(),
      zoneId: await resolveArticleZone(zoneId, latitude, longitude),
      engagementCount: 0,
      likes: 0,
      views: 0,
    };

    const created = await dataService.createArticle(newArticle);
    res.status(201).json({ article: created });
  } catch (err) {
    next(err);
  }
}

async function updateArticle(req, res, next) {
  try {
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
      "videoUrl",
      "contentType",
      "district",
      "zoneId",
      "summary",
      "socialLinks",
      "images",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body && req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.summary !== undefined) updates.summary = text(updates.summary, 300);
    if (updates.socialLinks !== undefined) {
      const social = readSocialLinks(updates.socialLinks);
      if (social.error) return res.status(400).json({ error: social.error });
      updates.socialLinks = social.links;
    }
    if (updates.images !== undefined) {
      const photos = readImages(updates.images);
      if (photos.error) return res.status(400).json({ error: photos.error });
      updates.images = photos.images;
      if (photos.images.length) updates.imageUrl = photos.images[0];
    }
    if ([updates.imageUrl, updates.videoUrl].some((url) => url && !isSafeUrl(String(url)))) {
      return res.status(400).json({ error: "Photo and video links must start with http:// or https://" });
    }

    if (updates.city !== undefined || updates.state !== undefined) {
      const state = await dataService.getAllState();
      const existing = state.articles.find((a) => a.id === req.params.id);
      if (existing) {
        const nextCity = updates.city ?? existing.city;
        const nextState = updates.state ?? existing.state;
        updates.location = [nextCity, nextState].filter(Boolean).join(", ");
      }
    }

    if (updates.zoneId !== undefined) {
      updates.zoneId = await resolveArticleZone(String(updates.zoneId), updates.latitude, updates.longitude);
    }

    const updated = await dataService.updateArticle(req.params.id, updates);
    if (!updated) {
      return res.status(404).json({ error: "Article not found" });
    }
    res.json({ article: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteArticle(req, res, next) {
  try {
    const deleted = await dataService.deleteArticle(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Article not found" });
    }
    await forgetArticle(req.params.id);
    res.json({ deletedId: req.params.id, success: true });
  } catch (err) {
    next(err);
  }
}

async function broadcastNotification(req, res, next) {
  try {
    const { title, articleId } = req.body || {};
    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: "Notification title is required" });
    }

    const notification = await dataService.createNotification({
      title: String(title).trim(),
      articleId,
    });

    if (!notification) {
      return res.status(404).json({ error: "Target article not found" });
    }

    res.status(201).json({ notification });
  } catch (err) {
    next(err);
  }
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
