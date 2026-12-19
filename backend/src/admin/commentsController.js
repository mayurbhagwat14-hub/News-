// Admin moderation of news comments.
const store = require("../shared/store");
const dataService = require("../shared/dataService");
const { removeComment } = require("../user/engagementController");

/** GET /comments?articleId=&q= — newest first, with the news headline and the user's phone. */
async function listComments(req, res) {
  const articleId = String(req.query.articleId || "");
  const q = String(req.query.q || "").trim().toLowerCase();
  const [comments, state, users] = await Promise.all([
    store.list("comments", articleId ? { articleId } : {}),
    dataService.getAllState(),
    store.list("users"),
  ]);
  const titles = new Map(state.articles.map((a) => [a.id, a.title]));
  const phones = new Map(users.map((u) => [u.id, u.phone]));
  const shown = comments
    .filter((c) => !q || `${c.text} ${c.userName}`.toLowerCase().includes(q))
    .slice(0, 500)
    .map((c) => ({ ...c, articleTitle: titles.get(c.articleId) || "(deleted news)", userPhone: phones.get(c.userId) || "" }));
  res.json({ comments: shown, total: comments.length });
}

/** DELETE /comments/:id — also removes its replies. */
async function deleteComment(req, res) {
  const comment = await store.findOne("comments", { id: String(req.params.id) });
  if (!comment) return res.status(404).json({ error: "Comment not found" });
  res.json(await removeComment(comment));
}

/** Remove the comments and likes of a deleted news. */
async function forgetArticle(articleId) {
  const [comments, likes] = await Promise.all([
    store.list("comments", { articleId }),
    store.list("articleLikes", { articleId }),
  ]);
  await Promise.all([
    ...comments.map((c) => store.remove("comments", c.id)),
    ...likes.map((l) => store.remove("articleLikes", l.id)),
  ]);
}

module.exports = { listComments, deleteComment, forgetArticle };
