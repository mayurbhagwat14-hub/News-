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

const newsroom = require("./newsroomController");

const { login, requireAdmin } = require("./adminAuth");

const router = express.Router();

router.post("/login", login);
router.use(requireAdmin); // every route below needs an admin token

router.get("/newsroom", newsroom.getNewsroom);
router.put("/reporters/:id/status", newsroom.setReporterStatus);
router.put("/submissions/:id/review", newsroom.reviewSubmission);
router.post("/payments", newsroom.addPayment);
router.put("/payments/:id/paid", newsroom.markPaymentPaid);
router.post("/epapers", newsroom.addEpaper);
router.delete("/epapers/:id", newsroom.deleteEpaper);

router.get("/stats", getDashboardStats);
router.get("/languages", getAdminLanguages);
router.put("/languages/:code/toggle", toggleLanguage);
router.get("/articles", listAdminArticles);
router.post("/articles", createArticle);
router.put("/articles/:id", updateArticle);
router.delete("/articles/:id", deleteArticle);
router.post("/notifications", broadcastNotification);

module.exports = router;
