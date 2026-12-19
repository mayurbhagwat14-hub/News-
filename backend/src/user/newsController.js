const dataService = require("../shared/dataService");
const wallet = require("../shared/wallet");

const NOMINATIM_BASE = "https://nominatim.openstreetmap.org";

// Readers never get who uploaded the news (name or account ids).
function formatArticle(article, bookmarkedSet) {
  const { author, reporterId, userId, earnViews, creditedViews, ...publicFields } = article;
  return {
    ...publicFields,
    isBookmarked: bookmarkedSet.has(article.id),
  };
}

// "today" is date based; every other tab matches the article category.
// Cricket stories also count as sports.
function matchesFilter(article, filter) {
  if (filter === "today") {
    return Date.now() - new Date(article.publishedAt).getTime() < 24 * 3600 * 1000;
  }
  if (filter === "sports") return ["sports", "cricket"].includes(article.filterCategory);
  return article.filterCategory === filter;
}

function applyLocationFilter(items, { state, city, district, location }) {
  let result = items;

  if (district && district !== "all") {
    const dt = String(district).trim().toLowerCase();
    result = result.filter((a) =>
      [a.district, a.city, a.location].some((v) => String(v || "").toLowerCase().includes(dt))
    );
  }

  if (state && state !== "all") {
    const st = String(state).trim().toLowerCase();
    result = result.filter(
      (a) =>
        String(a.state || "").toLowerCase().includes(st) ||
        String(a.location || "").toLowerCase().includes(st)
    );
  }

  if (city && city !== "all") {
    const ct = String(city).trim().toLowerCase();
    result = result.filter(
      (a) =>
        String(a.city || "").toLowerCase().includes(ct) ||
        String(a.location || "").toLowerCase().includes(ct)
    );
  }

  if (location && !state && !city && !district) {
    const loc = String(location).trim().toLowerCase();
    result = result.filter(
      (a) =>
        String(a.location || "").toLowerCase().includes(loc) ||
        String(a.state || "").toLowerCase().includes(loc) ||
        String(a.city || "").toLowerCase().includes(loc)
    );
  }

  return result;
}

// The chosen language comes first; news in other languages still shows after it,
// so a story uploaded in Hindi is not hidden from someone reading in English.
function preferLanguage(items, language) {
  if (!language || language === 'all') return items;
  const rank = (a) => ((a.language || 'en') === language ? 0 : 1);
  return items.slice().sort((a, b) => rank(a) - rank(b));
}

async function getCategories(req, res, next) {
  try {
    const db = await dataService.getAllState();
    res.json({
      mainCategories: db.mainCategories,
      filterTabs: db.filterTabs,
    });
  } catch (err) {
    next(err);
  }
}

async function getEnabledLanguages(req, res, next) {
  try {
    const db = await dataService.getAllState();
    const enabled = (db.languages || []).filter((lang) => lang.enabled);
    res.json({ languages: enabled });
  } catch (err) {
    next(err);
  }
}

async function getAvailableLocations(req, res, next) {
  try {
    const db = await dataService.getAllState();
    const stateMap = new Map();

    for (const art of db.articles || []) {
      const state = art.state || "Other";
      const city = art.city || "";
      if (!stateMap.has(state)) stateMap.set(state, new Set());
      if (city) stateMap.get(state).add(city);
    }

    const locations = Array.from(stateMap.entries())
      .map(([state, cities]) => ({
        state,
        cities: Array.from(cities).sort(),
      }))
      .sort((a, b) => a.state.localeCompare(b.state));

    res.json({ locations });
  } catch (err) {
    next(err);
  }
}

async function getHomeFeed(req, res, next) {
  try {
    const db = await dataService.getAllState();
    const bookmarkedSet = new Set(db.bookmarkedIds || []);
    const enabledLangs = new Set(
      (db.languages || []).filter((l) => l.enabled).map((l) => l.code)
    );
    const { category = "news", filter = "top-news", state, city, district, location, language, zoneId } = req.query;

    let filtered = db.articles.filter(
      (a) => enabledLangs.size === 0 || enabledLangs.has(a.language || "en")
    );

    filtered.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    filtered = preferLanguage(filtered, language);

    if (category && category !== "news" && category !== "my-places") {
      filtered = filtered.filter((a) => a.mainCategory === category);
    }

    if (filter && filter !== "top-news") {
      filtered = filtered.filter((a) => matchesFilter(a, filter));
    }

    const isLocalTab = category === "my-places" || filter === "state";
    if (zoneId || state || city || district || location) {
      if (isLocalTab) {
        // Local tab: news from the user's zone, plus news matching their state/district.
        const nearby = new Set(
          state || city || district || location
            ? applyLocationFilter(filtered, { state, city, district, location }).map((a) => a.id)
            : []
        );
        filtered = filtered.filter((a) => (zoneId && a.zoneId === zoneId) || nearby.has(a.id));
      } else {
        // Prioritize stories from the user's detected city/state while keeping broader news
        const st = String(state || "").trim().toLowerCase();
        const ct = String(city || "").trim().toLowerCase();
        filtered.sort((a, b) => {
          const aScore =
            (zoneId && a.zoneId === zoneId ? 3 : 0) +
            (ct && String(a.city || "").toLowerCase().includes(ct) ? 2 : 0) +
            (st && String(a.state || "").toLowerCase().includes(st) ? 1 : 0);
          const bScore =
            (zoneId && b.zoneId === zoneId ? 3 : 0) +
            (ct && String(b.city || "").toLowerCase().includes(ct) ? 2 : 0) +
            (st && String(b.state || "").toLowerCase().includes(st) ? 1 : 0);
          return bScore - aScore;
        });
      }
    } else if (category === "my-places") {
      const localOnly = filtered.filter((a) => a.mainCategory === "my-places");
      if (localOnly.length > 0) filtered = localOnly;
    }

    // Every story appears in only one section: featured, headlines, trending, then the rest as latest.
    const used = new Set();
    const take = (list, n) => {
      const out = list.filter((a) => !used.has(a.id)).slice(0, n);
      out.forEach((a) => used.add(a.id));
      return out.map((a) => formatArticle(a, bookmarkedSet));
    };
    const flaggedFeatured = filtered.filter((a) => a.isFeatured);
    const flaggedTrending = filtered.filter((a) => a.isTrending).sort((a, b) => b.views - a.views);
    const byViews = filtered.slice().sort((a, b) => b.views - a.views);

    const breaking =
      filtered.find((a) => a.isBreaking) ||
      db.articles.find((a) => a.isBreaking) ||
      null;
    const featured = flaggedFeatured.length > 0 ? take(flaggedFeatured, 5) : take(filtered, 1);
    const topHeadlines = take(filtered.filter((a) => a.isTopHeadline), 4);
    const trending = take(flaggedTrending.length > 0 ? flaggedTrending : byViews.filter((a) => a.views > 0), 6);
    const latest = take(filtered, 20);

    res.json({
      breaking: breaking ? formatArticle(breaking, bookmarkedSet) : null,
      featured,
      topHeadlines,
      trending,
      latest,
      total: filtered.length,
    });
  } catch (err) {
    next(err);
  }
}

async function getNewsList(req, res, next) {
  try {
    const db = await dataService.getAllState();
    const bookmarkedSet = new Set(db.bookmarkedIds || []);
    const enabledLangs = new Set(
      (db.languages || []).filter((l) => l.enabled).map((l) => l.code)
    );
    const {
      type,
      category,
      filter,
      state,
      city,
      district,
      language,
      q,
      page = "1",
      limit = "10",
    } = req.query;

    let items = db.articles.filter(
      (a) => enabledLangs.size === 0 || enabledLangs.has(a.language || "en")
    );

    items.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    if (type === "videos") {
      items = items.filter((a) => a.hasVideo || a.videoUrl || a.contentType === "video");
    } else if (type === "stories") {
      items = items.filter((a) => a.contentType === "story");
    } else if (type === "headlines") {
      items = items.filter((a) => a.isTopHeadline);
    } else if (type === "trending") {
      items = items
        .filter((a) => a.isTrending)
        .sort((a, b) => b.views - a.views);
    } else if (type === "shorts") {
      const videoItems = items.filter((a) => a.hasVideo || a.videoUrl);
      items = (videoItems.length > 0 ? videoItems : items)
        .slice()
        .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    } else if (type === "for-you") {
      items = items.filter((a) => bookmarkedSet.has(a.id) || a.isTrending);
    }

    if (category && category !== "news") {
      items = items.filter((a) => a.mainCategory === category);
    }

    if (filter && filter !== "top-news") {
      items = items.filter((a) => matchesFilter(a, filter));
    }

    if (state || city || district) {
      items = applyLocationFilter(items, { state, city, district });
    }

    if (q) {
      const query = String(q).trim().toLowerCase();
      items = items.filter(
        (a) =>
          a.title.toLowerCase().includes(query) ||
          a.description.toLowerCase().includes(query) ||
          a.categoryLabel.toLowerCase().includes(query) ||
          String(a.state || "").toLowerCase().includes(query) ||
          String(a.city || "").toLowerCase().includes(query) ||
          a.location.toLowerCase().includes(query)
      );
    }

    items = preferLanguage(items, language);

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit, 10) || 10));
    const start = (pageNum - 1) * limitNum;
    const paginated = items.slice(start, start + limitNum);

    res.json({
      articles: paginated.map((a) => formatArticle(a, bookmarkedSet)),
      page: pageNum,
      limit: limitNum,
      total: items.length,
      hasMore: start + limitNum < items.length,
    });
  } catch (err) {
    next(err);
  }
}

async function getArticleById(req, res, next) {
  try {
    const article = await dataService.incrementArticleViews(req.params.id);
    if (!article) {
      return res.status(404).json({ error: "Article not found" });
    }
    // Earnings for the uploader; runs in the background and never fails the request.
    wallet.recordView(article, req);
    const db = await dataService.getAllState();
    const bookmarkedSet = new Set(db.bookmarkedIds || []);
    res.json({ article: formatArticle(article, bookmarkedSet) });
  } catch (err) {
    next(err);
  }
}

async function getBookmarks(req, res, next) {
  try {
    const db = await dataService.getAllState();
    const bookmarkedSet = new Set(db.bookmarkedIds || []);
    const saved = db.articles
      .filter((a) => bookmarkedSet.has(a.id))
      .map((a) => formatArticle(a, bookmarkedSet));
    res.json({ articles: saved, total: saved.length });
  } catch (err) {
    next(err);
  }
}

async function toggleBookmark(req, res, next) {
  try {
    const result = await dataService.toggleBookmark(req.params.id);
    if (!result) {
      return res.status(404).json({ error: "Article not found" });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getNotifications(req, res, next) {
  try {
    const db = await dataService.getAllState();
    const unreadCount = db.notifications.filter((n) => !n.read).length;
    res.json({
      unreadCount,
      notifications: db.notifications,
    });
  } catch (err) {
    next(err);
  }
}

async function markNotificationRead(req, res, next) {
  try {
    const result = await dataService.markNotificationRead(req.params.id);
    if (!result) {
      return res.status(404).json({ error: "Notification not found" });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function reverseGeocode(req, res) {
  const { lat, lon } = req.query;
  if (!lat || !lon) {
    return res.status(400).json({ error: "lat and lon query params are required" });
  }

  try {
    const url = `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lon)}&addressdetails=1`;
    const response = await fetch(url, {
      headers: { "User-Agent": "NewsApp/1.0 (local-dev)" },
    });
    if (!response.ok) {
      throw new Error(`Map API responded with ${response.status}`);
    }
    const data = await response.json();
    const addr = data.address || {};
    const city =
      addr.city || addr.town || addr.village || addr.state_district || addr.county || "";
    const state = addr.state || "";

    res.json({
      city,
      state,
      country: addr.country || "",
      displayName: data.display_name || `${city}${city && state ? ", " : ""}${state}`,
      latitude: Number(lat),
      longitude: Number(lon),
    });
  } catch (err) {
    res.status(502).json({ error: err.message || "Failed to reverse geocode location" });
  }
}

async function detectIpLocation(req, res) {
  try {
    const response = await fetch("https://ipapi.co/json/", {
      headers: { "User-Agent": "NewsApp/1.0" },
    });
    if (!response.ok) {
      throw new Error(`IP geo responded with ${response.status}`);
    }
    const data = await response.json();
    res.json({
      city: data.city || "",
      state: data.region || "",
      country: data.country_name || "",
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      source: "ip",
    });
  } catch {
    res.json({
      city: "New Delhi",
      state: "Delhi",
      country: "India",
      latitude: 28.6139,
      longitude: 77.209,
      source: "default",
    });
  }
}

async function searchPlace(req, res) {
  const { q } = req.query;
  if (!q || !String(q).trim()) {
    return res.json({ places: [] });
  }

  try {
    const url = `${NOMINATIM_BASE}/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=in&q=${encodeURIComponent(
      String(q).trim()
    )}`;
    const response = await fetch(url, {
      headers: { "User-Agent": "NewsApp/1.0 (local-dev)" },
    });
    if (!response.ok) {
      throw new Error(`Map API responded with ${response.status}`);
    }
    const results = await response.json();
    const places = results.map((item) => {
      const addr = item.address || {};
      const city =
        addr.city || addr.town || addr.village || addr.state_district || item.name || "";
      const state = addr.state || "";
      return {
        city,
        state,
        country: addr.country || "",
        displayName: item.display_name,
        latitude: Number(item.lat),
        longitude: Number(item.lon),
      };
    });

    res.json({ places });
  } catch (err) {
    res.status(502).json({ error: err.message || "Failed to search places" });
  }
}

module.exports = {
  getCategories,
  getEnabledLanguages,
  getAvailableLocations,
  getHomeFeed,
  getNewsList,
  getArticleById,
  getBookmarks,
  toggleBookmark,
  getNotifications,
  markNotificationRead,
  reverseGeocode,
  detectIpLocation,
  searchPlace,
};
