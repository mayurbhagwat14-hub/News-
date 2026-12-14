// News sent for admin approval, by a reporter or by a user (citizen news).
const store = require("./store");
const { text, isSafeUrl } = require("./validate");

/**
 * Validate the news fields and save a pending submission.
 * `owner` = { source: "reporter" | "user", reporterId?, userId?, zoneId, state, district }.
 * Returns { submission } or { error }.
 */
async function createSubmission(body = {}, owner) {
  const title = text(body.title, 200);
  const description = text(body.description, 10000);
  const imageUrl = text(body.imageUrl, 1000);
  const videoUrl = text(body.videoUrl, 1000);
  const contentType = ["article", "video", "story"].includes(body.contentType) ? body.contentType : "article";

  if (!title || !description) return { error: "Headline and news details are required" };
  if ([imageUrl, videoUrl].some((url) => url && !isSafeUrl(url))) {
    return { error: "Photo and video links must start with http:// or https://" };
  }
  if (contentType === "video" && !videoUrl) return { error: "Video news needs a video link" };

  const submission = await store.insert("submissions", {
    source: owner.source,
    reporterId: owner.reporterId || "",
    userId: owner.userId || "",
    zoneId: owner.zoneId || "",
    title,
    description,
    contentType,
    filterCategory: text(body.filterCategory, 30) || "state",
    language: text(body.language, 5) || "en",
    state: text(body.state, 60) || owner.state || "",
    district: text(body.district, 60) || owner.district || "",
    imageUrl,
    videoUrl,
    status: "pending",
    adminNote: "",
    articleId: "",
  });
  return { submission };
}

module.exports = { createSubmission };
