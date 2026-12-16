const express = require("express");
const c = require("./reporterController");
const { kycUpload } = require("../shared/kyc");
const { uploadMedia } = require("../shared/mediaUpload");

const router = express.Router();

router.post("/register", kycUpload, c.register);
router.post("/login", c.login);
router.get("/dashboard", c.requireReporter, c.getDashboard);
router.post("/news", c.requireReporter, c.submitNews);
router.post("/uploads", c.requireReporter, uploadMedia);
router.post("/kyc", c.requireReporter, kycUpload, c.resubmitKyc);

module.exports = router;
