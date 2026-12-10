const express = require("express");
const {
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
} = require("./newsController");

const { getEpapers, sendContactMessage, likeArticle } = require("./portalController");

const router = express.Router();

router.get("/epapers", getEpapers);
router.post("/contact", sendContactMessage);
router.post("/news/:id/like", likeArticle);

router.get("/categories", getCategories);
router.get("/languages", getEnabledLanguages);
router.get("/locations", getAvailableLocations);
router.get("/geo/reverse", reverseGeocode);
router.get("/geo/ip", detectIpLocation);
router.get("/geo/search", searchPlace);
router.get("/home", getHomeFeed);
router.get("/news", getNewsList);
router.get("/news/:id", getArticleById);
router.get("/bookmarks", getBookmarks);
router.post("/bookmarks/:id/toggle", toggleBookmark);
router.get("/notifications", getNotifications);
router.post("/notifications/:id/read", markNotificationRead);

module.exports = router;
