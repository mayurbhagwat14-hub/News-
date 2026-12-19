// Likes, comments (with one level of replies), shares and video views of published news.
// Liking and commenting need a logged-in user; reading counts and comments does not.
const crypto = require("crypto");
const store = require("../shared/store");
const dataService = require("../shared/dataService");
const wallet = require("../shared/wallet");
const { text } = require("../shared/validate");
const { isMongoReady } = require("../config/database");
const Article = require("../models/Article");
const { readDb } = require("../shared/db");

const COMMENT_MAX = 500;
const COMMENT_GAP_MS = 3000; // one comment per user every 3 seconds
const SHARE_GAP_MS = 60 * 1000;
const VIEW_GAP_MS = 30 * 60 * 1000;
const lastComment = new Map(); // userId -> time
const recent = new Map(); // "kind|articleId|viewer" -> expiresAt (share / view de-duplication)
setInterval(() => {
  const now = Date.now();
  for (const [key, at] of recent) if (at < now) recent.delete(key);
  for (const [key, at] of lastComment) if (at + COMMENT_GAP_MS < now) lastComment.delete(key);
}, 10 * 60 * 1000).unref();

const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");
const likeId = (articleId, userId) => `lk-${articleId}-${userId}`;
const viewerKey = (req) => (req.user ? `u:${req.user.id}` : `a:${sha256(`${req.ip}|${req.headers["user-agent"] || ""}`)}`);

/** True once per `gapMs` for this viewer + article + kind. */
function firstTime(kind, articleId, req, gapMs) {
  const key = `${kind}|${articleId}|${viewerKey(req)}`;
  if ((recent.get(key) || 0) > Date.now()) return false;
  recent.set(key, Date.now() + gapMs);
  return true;
}

async function findArticle(id) {
  const articleId = String(id || "");
  if (isMongoReady()) return Article.findOne({ id: articleId }).lean();
  return readDb().articles.find((a) => a.id === articleId) || null;
}

/** Middleware: sets req.user when a valid user token is sent, never rejects. */
async function optionalUser(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "").trim();
  if (token) {
    const user = await store.findOne("users", { sessionHash: sha256(token) });
    if (user && user.status !== "blocked") req.user = user;
  }
  next();
}

const counts = (a) => ({
  likes: a.likes || 0,
  comments: a.commentCount || 0,
  shares: a.shareCount || 0,
  views: a.views || 0,
});

/** GET /engagement?ids=a,b,c — counts for several news, and which ones this user liked. */
async function getEngagement(req, res) {
  const ids = String(req.query.ids || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 50);
  const articles = (await Promise.all(ids.map(findArticle))).filter(Boolean);
  const liked = req.user
    ? new Set(
        (await Promise.all(articles.map((a) => store.findOne("articleLikes", { id: likeId(a.id, req.user.id) }))))
          .filter(Boolean)
          .map((l) => l.articleId)
      )
    : new Set();
  const items = Object.fromEntries(articles.map((a) => [a.id, { ...counts(a), liked: liked.has(a.id) }]));
  res.json({ items });
}

/** POST /news/:id/like { liked: true | false } — set this user's like. */
async function setLike(req, res) {
  const article = await findArticle(req.params.id);
  if (!article) return res.status(404).json({ error: "News not found" });
  const want = req.body?.liked !== false;
  const id = likeId(article.id, req.user.id);
  let changed = false;

  if (want) {
    if (!(await store.findOne("articleLikes", { id }))) {
      try {
        await store.insert("articleLikes", { id, articleId: article.id, userId: req.user.id });
        changed = true;
      } catch (err) {
        if (err.code !== 11000) throw err; // a parallel request already liked it
      }
    }
  } else {
    changed = await store.remove("articleLikes", id);
  }

  const updated = changed ? await dataService.bumpArticleCount(article.id, "likes", want ? 1 : -1) : article;
  res.json({ liked: want, likes: updated?.likes || 0 });
}

const publicComment = (c, userId) => ({
  id: c.id,
  articleId: c.articleId,
  parentId: c.parentId || "",
  userName: c.userName,
  text: c.text,
  createdAt: c.createdAt,
  mine: Boolean(userId && c.userId === userId),
});

/** GET /news/:id/comments — newest comments first, each with its replies (oldest first). */
async function listComments(req, res) {
  const all = await store.list("comments", { articleId: String(req.params.id) });
  const replies = new Map();
  for (const c of all) {
    if (!c.parentId) continue;
    if (!replies.has(c.parentId)) replies.set(c.parentId, []);
    replies.get(c.parentId).unshift(publicComment(c, req.user?.id)); // list is newest first
  }
  const comments = all
    .filter((c) => !c.parentId)
    .slice(0, 200)
    .map((c) => ({ ...publicComment(c, req.user?.id), replies: replies.get(c.id) || [] }));
  res.json({ comments, total: all.length });
}

/** POST /news/:id/comments { text, parentId? } */
async function addComment(req, res) {
  const article = await findArticle(req.params.id);
  if (!article) return res.status(404).json({ error: "News not found" });
  const body = text(req.body?.text, COMMENT_MAX + 1);
  if (!body) return res.status(400).json({ error: "Write a comment" });
  if (body.length > COMMENT_MAX) return res.status(400).json({ error: `Comment can be at most ${COMMENT_MAX} characters` });
  if ((lastComment.get(req.user.id) || 0) + COMMENT_GAP_MS > Date.now()) {
    return res.status(429).json({ error: "Please wait a moment before commenting again" });
  }

  let parentId = "";
  if (req.body?.parentId) {
    const parent = await store.findOne("comments", { id: String(req.body.parentId) });
    if (!parent || parent.articleId !== article.id) return res.status(404).json({ error: "The comment you replied to was deleted" });
    parentId = parent.parentId || parent.id; // a reply to a reply joins the same thread
  }

  lastComment.set(req.user.id, Date.now());
  const comment = await store.insert("comments", {
    articleId: article.id,
    userId: req.user.id,
    userName: req.user.name || "User",
    text: body,
    parentId,
  });
  const updated = await dataService.bumpArticleCount(article.id, "commentCount", 1);
  res.status(201).json({ comment: { ...publicComment(comment, req.user.id), replies: [] }, comments: updated?.commentCount || 0 });
}

/** Delete a comment and, for a top-level comment, its replies. Returns how many were removed. */
async function removeComment(comment) {
  const replies = comment.parentId ? [] : await store.list("comments", { parentId: comment.id });
  let removed = 0;
  for (const c of [comment, ...replies]) if (await store.remove("comments", c.id)) removed += 1;
  const updated = removed ? await dataService.bumpArticleCount(comment.articleId, "commentCount", -removed) : null;
  return { removed, comments: updated?.commentCount };
}

/** DELETE /comments/:id — users delete their own comments. */
async function deleteOwnComment(req, res) {
  const comment = await store.findOne("comments", { id: String(req.params.id) });
  if (!comment) return res.status(404).json({ error: "Comment not found" });
  if (comment.userId !== req.user.id) return res.status(403).json({ error: "You can delete only your own comments" });
  res.json(await removeComment(comment));
}

/** POST /news/:id/share { channel } — counted once a minute per viewer. */
async function recordShare(req, res) {
  const article = await findArticle(req.params.id);
  if (!article) return res.status(404).json({ error: "News not found" });
  const updated = firstTime("share", article.id, req, SHARE_GAP_MS)
    ? await dataService.bumpArticleCount(article.id, "shareCount", 1)
    : article;
  res.json({ shares: updated?.shareCount || 0 });
}

/** POST /news/:id/view — a video watched in Shorts (the story page counts its own view). */
async function recordView(req, res) {
  const article = await findArticle(req.params.id);
  if (!article) return res.status(404).json({ error: "News not found" });
  let updated = article;
  if (firstTime("view", article.id, req, VIEW_GAP_MS)) {
    updated = await dataService.bumpArticleCount(article.id, "views", 1);
    wallet.recordView(updated, req); // uploader's earnings (has its own unique-view rules)
  }
  res.json({ views: updated?.views || 0 });
}

module.exports = {
  optionalUser,
  getEngagement,
  setLike,
  listComments,
  addComment,
  deleteOwnComment,
  removeComment,
  recordShare,
  recordView,
};
