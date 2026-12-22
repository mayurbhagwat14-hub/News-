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
const zones = require("./zoneController");
const people = require("./peopleController");
const wallet = require("./walletController");
const comments = require("./commentsController");

const { login, requireAdmin } = require("./adminAuth");
const { uploadMedia } = require("../shared/mediaUpload");

const router = express.Router();

router.post("/login", login);
router.use(requireAdmin); // every route below needs an admin token

router.get("/newsroom", newsroom.getNewsroom);
router.post("/uploads", uploadMedia);
router.get("/comments", comments.listComments);
router.delete("/comments/:id", comments.deleteComment);

router.get("/zones", zones.listZones);
router.post("/zones", zones.createZone);
router.get("/zones/:id", zones.getZone);
router.put("/zones/:id", zones.updateZone);
router.put("/zones/:id/active", zones.setZoneActive);
router.delete("/zones/:id", zones.deleteZone);

router.get("/users", people.listUsers);
router.get("/people/:kind/:id", people.getPerson);
router.put("/people/:kind/:id/kyc", people.reviewKyc);
router.put("/people/:kind/:id/status", people.setStatus);
router.put("/people/:kind/:id/zone", people.setZone);
router.get("/kyc-files/:name", people.getKycFile);
router.get("/profile-requests", people.listProfileRequests);
router.put("/profile-requests/:id/review", people.handleProfileRequestReview);

router.put("/submissions/:id/review", newsroom.reviewSubmission);
router.get("/wallet/settings", wallet.getSettings);
router.put("/wallet/settings", wallet.saveSettings);
router.get("/wallet/withdrawals", wallet.listWithdrawals);
router.put("/wallet/withdrawals/:id/review", wallet.reviewWithdrawal);
router.get("/wallet/accounts", wallet.listAccounts);
router.get("/wallet/accounts/:type/:id", wallet.getAccount);
router.post("/wallet/accounts/:type/:id/adjust", wallet.adjust);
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
