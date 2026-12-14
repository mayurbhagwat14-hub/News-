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

const { login, requireAdmin } = require("./adminAuth");

const router = express.Router();

router.post("/login", login);
router.use(requireAdmin); // every route below needs an admin token

router.get("/newsroom", newsroom.getNewsroom);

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
