const mongoose = require("mongoose");

const articleSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    mainCategory: { type: String, default: "news", index: true },
    filterCategory: { type: String, default: "national", index: true },
    categoryLabel: { type: String, default: "News" },
    imageUrl: { type: String, default: "/images/news/global-summit.svg" },
    publishedAt: { type: String, default: () => new Date().toISOString() },
    author: { type: String, default: "News Desk" },
    language: { type: String, default: "en", index: true },
    location: { type: String, default: "New Delhi, Delhi" },
    state: { type: String, default: "Delhi", index: true },
    city: { type: String, default: "New Delhi", index: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    isFeatured: { type: Boolean, default: false },
    isBreaking: { type: Boolean, default: false },
    isTopHeadline: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    hasVideo: { type: Boolean, default: false },
    videoUrl: { type: String, default: "" },
    engagementCount: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    contentType: { type: String, default: "article", index: true },
    district: { type: String, default: "", index: true },
    reporterId: { type: String, default: "", index: true },
    userId: { type: String, default: "" },
    zoneId: { type: String, default: "", index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Article", articleSchema);
