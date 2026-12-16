const mongoose = require("mongoose");
const crypto = require("crypto");
const dns = require("dns");
const { initDb, createSeedData, readDb, writeDb } = require("../shared/db");
const { ZONES } = require("./defaultZones");
const Article = require("../models/Article");
const Language = require("../models/Language");
const Notification = require("../models/Notification");
const Bookmark = require("../models/Bookmark");

let mongoConnected = false;
let retryTimer = null;
const RETRY_MS = 15000;

/** Zones for all of India, added when there are none, so users can always pick a zone. */
function defaultZoneDocs() {
  return ZONES.map((z) => ({
    id: `zon-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    ...z,
    country: "India",
    unit: "kilometer",
    isActive: true,
  }));
}

async function ensureMongoZones() {
  const { zones: Zone } = require("../models/Portal");
  if ((await Zone.countDocuments()) === 0) {
    await Zone.insertMany(defaultZoneDocs());
    console.log("No zones found: added default India zones to MongoDB");
  }
}

function ensureJsonZones() {
  const db = readDb();
  if (!db.zones || db.zones.length === 0) {
    db.zones = defaultZoneDocs();
    writeDb(db);
    console.log("No zones found: added default India zones to local JSON");
  }
}

/** Keep trying MongoDB in the background after a failed start; switch over once it connects. */
function scheduleMongoRetry(uri) {
  if (retryTimer) return;
  retryTimer = setInterval(async () => {
    if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) return;
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
      await seedMongoIfEmpty();
      await ensureMongoZones();
      mongoConnected = true;
      clearInterval(retryTimer);
      retryTimer = null;
      console.log("Reconnected to MongoDB: now using MongoDB instead of local JSON");
    } catch (err) {
      console.warn(`MongoDB retry failed (${err.message}). Trying again in ${RETRY_MS / 1000}s.`);
    }
  }, RETRY_MS);
  retryTimer.unref?.(); // never keep a script alive just for retries
}

async function seedMongoIfEmpty() {
  const seed = createSeedData();

  const [articleCount, langCount] = await Promise.all([
    Article.countDocuments(),
    Language.countDocuments(),
  ]);

  if (articleCount === 0) {
    await Article.insertMany(seed.articles);
  }
  if (langCount === 0) {
    await Language.insertMany(seed.languages);
  }
  const notifCount = await Notification.countDocuments();
  if (notifCount === 0) {
    await Notification.insertMany(seed.notifications);
  }
  const bookmarkCount = await Bookmark.countDocuments();
  if (bookmarkCount === 0 && seed.bookmarkedIds?.length > 0) {
    await Bookmark.insertMany(seed.bookmarkedIds.map((articleId) => ({ articleId })));
  }
}

async function connectDatabase() {
  initDb();
  const uri = process.env.MONGO_URI;

  if (uri && uri.startsWith("mongodb+srv://")) {
    const servers = dns.getServers();
    if (servers.every((s) => s === "127.0.0.1" || s === "::1")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
    }
  }

  if (!uri) {
    console.warn("MONGO_URI not set. Using local JSON persistence.");
    ensureJsonZones();
    mongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    });
    await seedMongoIfEmpty();
    await ensureMongoZones();
    mongoConnected = true;
    console.log("Connected to MongoDB via MONGO_URI");
    return true;
  } catch (err) {
    mongoConnected = false;
    console.warn(
      `MongoDB not reachable (${err.message}). Using local JSON for now and retrying every ${RETRY_MS / 1000}s.`
    );
    ensureJsonZones();
    scheduleMongoRetry(uri);
    return false;
  }
}

function isMongoReady() {
  return mongoConnected && mongoose.connection.readyState === 1;
}

module.exports = {
  connectDatabase,
  isMongoReady,
};
