const express = require("express");
const {
  getDashboardStats,
  getAdminLanguages,
  toggleLanguage,
  listAdminArticles,
  createArticle,
  updateArticle,
  deleteArticle,
  broadcastNotification,
} = require("./adminController");

const router = express.Router();

router.get("/stats", getDashboardStats);
router.get("/languages", getAdminLanguages);
router.put("/languages/:code/toggle", toggleLanguage);
router.get("/articles", listAdminArticles);
router.post("/articles", createArticle);
router.put("/articles/:id", updateArticle);
router.delete("/articles/:id", deleteArticle);
router.post("/notifications", broadcastNotification);

module.exports = router;
