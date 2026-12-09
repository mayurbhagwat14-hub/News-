const express = require("express");
const {
  getCategories,
  getHomeFeed,
  getNewsList,
  getArticleById,
  getBookmarks,
  toggleBookmark,
  getNotifications,
  markNotificationRead,
} = require("./newsController");

const router = express.Router();

router.get("/categories", getCategories);
router.get("/home", getHomeFeed);
router.get("/news", getNewsList);
router.get("/news/:id", getArticleById);
router.get("/bookmarks", getBookmarks);
router.post("/bookmarks/:id/toggle", toggleBookmark);
router.get("/notifications", getNotifications);
router.post("/notifications/:id/read", markNotificationRead);

module.exports = router;
