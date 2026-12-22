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

const auth = require("./userAuthController");
const { kycUpload } = require("../shared/kyc");
const { uploadMedia } = require("../shared/mediaUpload");
const { listActiveZones, detectZoneForPoint } = require("./zonePublicController");
const { getEpapers, sendContactMessage } = require("./portalController");
const engage = require("./engagementController");

const router = express.Router();

router.post("/auth/send-otp", auth.sendOtp);
router.post("/auth/verify-otp", auth.verifyOtp);
router.get("/auth/me", auth.requireUser, auth.getMe);
router.post("/auth/logout", auth.requireUser, auth.logout);
router.post("/auth/zone", auth.requireUser, auth.setZone);
router.post("/auth/kyc", auth.requireUser, kycUpload, auth.submitKyc);
router.get("/auth/profile-request", auth.requireUser, auth.getProfileRequest);
router.post("/auth/profile-request", auth.requireUser, kycUpload, auth.requestProfileUpdate);
router.get("/submissions", auth.requireUser, auth.mySubmissions);
router.post("/submissions", auth.requireUser, auth.submitNews);
router.post("/uploads", auth.requireUser, uploadMedia);
router.get("/wallet", auth.requireUser, auth.getWallet);
router.post("/wallet/withdraw", auth.requireUser, auth.withdraw);

router.get("/zones", listActiveZones);
router.get("/zones/detect", detectZoneForPoint);

router.get("/epapers", getEpapers);
router.post("/contact", sendContactMessage);
router.get("/engagement", engage.optionalUser, engage.getEngagement);
router.post("/news/:id/like", auth.requireUser, engage.setLike);
router.get("/news/:id/comments", engage.optionalUser, engage.listComments);
router.post("/news/:id/comments", auth.requireUser, engage.addComment);
router.delete("/comments/:id", auth.requireUser, engage.deleteOwnComment);
router.post("/news/:id/share", engage.optionalUser, engage.recordShare);
router.post("/news/:id/view", engage.optionalUser, engage.recordView);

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
