require("dotenv").config();
const mongoose = require("mongoose");
const { createSeedData } = require("../shared/db");
const Article = require("../models/Article");
const Language = require("../models/Language");
const Notification = require("../models/Notification");
const Bookmark = require("../models/Bookmark");

async function runSeed() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is not set in backend/.env");
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  const seed = createSeedData();

  for (const art of seed.articles) {
    await Article.updateOne({ id: art.id }, { $setOnInsert: art }, { upsert: true });
  }

  for (const lang of seed.languages) {
    await Language.updateOne({ code: lang.code }, { $setOnInsert: lang }, { upsert: true });
  }

  for (const notif of seed.notifications) {
    await Notification.updateOne({ id: notif.id }, { $setOnInsert: notif }, { upsert: true });
  }

  for (const articleId of seed.bookmarkedIds || []) {
    await Bookmark.updateOne(
      { articleId },
      { $setOnInsert: { articleId } },
      { upsert: true }
    );
  }

  const [articlesCount, langsCount, notifsCount, bookmarksCount] = await Promise.all([
    Article.countDocuments(),
    Language.countDocuments(),
    Notification.countDocuments(),
    Bookmark.countDocuments(),
  ]);

  console.log(
    `Seeded MongoDB: ${articlesCount} articles, ${langsCount} languages, ${notifsCount} notifications, ${bookmarksCount} bookmarks`
  );
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
