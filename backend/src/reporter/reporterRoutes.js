const express = require("express");
const c = require("./reporterController");

const router = express.Router();

router.post("/register", c.register);
router.post("/login", c.login);
router.get("/dashboard", c.requireReporter, c.getDashboard);
router.post("/news", c.requireReporter, c.submitNews);

module.exports = router;
