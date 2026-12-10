const mongoose = require("mongoose");
const { initDb, createSeedData } = require("../shared/db");
const Article = require("../models/Article");
const Language = require("../models/Language");
const Notification = require("../models/Notification");
const Bookmark = require("../models/Bookmark");

let mongoConnected = false;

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

  if (!uri) {
    console.warn("MONGO_URI not set. Using local JSON persistence.");
    mongoConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    await seedMongoIfEmpty();
    mongoConnected = true;
    console.log("Connected to MongoDB via MONGO_URI");
    return true;
  } catch (err) {
    mongoConnected = false;
    console.warn(
      `MongoDB not reachable (${err.message}). Using local JSON persistence fallback.`
    );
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
