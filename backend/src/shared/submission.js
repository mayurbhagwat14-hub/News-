// News sent for admin approval, by a reporter or by a user (citizen news).
const store = require("./store");
const { text, isSafeUrl } = require("./validate");
const { SOURCES, findCategory } = require("./categories");

/**
 * Validate the news fields and save a pending submission.
 * `owner` = { source: "reporter" | "user", reporterId?, userId?, zoneId, state, district }.
 * Returns { submission } or { error }.
 */
async function createSubmission(body = {}, owner) {
  const title = text(body.title, 200);
  const description = text(body.description, 10000);
  const images = Array.isArray(body.images)
    ? body.images.map((u) => text(u, 1000)).filter((u) => u && isSafeUrl(u)).slice(0, 10)
    : [];
  const imageUrl = images[0] || text(body.imageUrl, 1000);
  const videoUrl = text(body.videoUrl, 1000);
  const contentType = ["article", "video", "story"].includes(body.contentType) ? body.contentType : "article";

  if (!title || !description) return { error: "Headline and news details are required" };
  if ([imageUrl, videoUrl, ...images].some((url) => url && !isSafeUrl(url))) {
    return { error: "Photo and video links must start with http:// or https://" };
  }
  if (contentType === "video" && !videoUrl) return { error: "Video news needs a video link" };
  if (body.declared !== true && body.declared !== "true") {
    return { error: "Please confirm the news is true and you have the right to share the media" };
  }

  const pincode = text(body.pincode, 6);
  if (pincode && !/^\d{6}$/.test(pincode)) return { error: "Pincode must be 6 digits" };
  const eventDate = text(body.eventDate, 10);
  if (eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return { error: "Invalid date" };
  const eventTime = text(body.eventTime, 5);
  if (eventTime && !/^\d{2}:\d{2}$/.test(eventTime)) return { error: "Invalid time" };
  const tags = (Array.isArray(body.tags) ? body.tags : String(body.tags || "").split(","))
    .map((t) => text(t, 30).replace(/^#/, ""))
    .filter(Boolean)
    .slice(0, 8);

  const socialLinks = Array.isArray(body.socialLinks)
    ? body.socialLinks
        .map((l) => ({
          platform: text(l?.platform, 30),
          url: text(l?.url, 500),
        }))
        .filter((l) => l.platform && l.url && isSafeUrl(l.url))
        .slice(0, 6)
    : [];

  const submission = await store.insert("submissions", {
    source: owner.source,
    reporterId: owner.reporterId || "",
    userId: owner.userId || "",
    zoneId: owner.zoneId || "",
    title,
    description,
    contentType,
    mainCategory: text(body.mainCategory, 40) || "news",
    filterCategory: findCategory(body.filterCategory) ? body.filterCategory : "state",
    priority: body.priority === "breaking" ? "breaking" : "normal",
    summary: text(body.summary, 300),
    tags,
    place: text(body.place, 80),
    locality: text(body.locality, 120),
    pincode,
    eventDate,
    eventTime,
    // Where the news came from; `source` above says who sent it (user | reporter).
    newsSource: SOURCES.includes(body.source) ? body.source : "eyewitness",
    sourceName: text(body.sourceName, 100),
    imageCaption: text(body.imageCaption, 200),
    declared: true,
    language: text(body.language, 5) || "en",
    state: text(body.state, 60) || owner.state || "",
    district: text(body.district, 60) || owner.district || "",
    city: text(body.city, 60) || text(body.place, 60) || "",
    imageUrl,
    images,
    videoUrl,
    socialLinks,
    status: "pending",
    adminNote: "",
    articleId: "",
  });
  return { submission };
}

module.exports = { createSubmission };
