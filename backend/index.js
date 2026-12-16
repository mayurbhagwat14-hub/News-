require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const { connectDatabase, isMongoReady } = require("./src/config/database");
const userNewsRoutes = require("./src/user/newsRoutes");
const adminRoutes = require("./src/admin/adminRoutes");
const reporterRoutes = require("./src/reporter/reporterRoutes");

const app = express();
const PORT = process.env.PORT || 3000;
// Behind a host's HTTPS proxy (Render), trust it so req.protocol is "https"
// and uploaded media URLs are not blocked as mixed content.
if (process.env.TRUST_PROXY === "true" || process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}
// FRONTEND_URL may list several origins, comma-separated.
const ALLOWED_ORIGINS = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);
// In development also allow the app from localhost, 127.0.0.1 or a LAN IP on any port
// (Vite moving to 5174, testing from a phone on the same Wi-Fi).
const DEV_ORIGIN =
  /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;
const isDev = process.env.NODE_ENV !== "production";

app.use(
  cors({
    origin(origin, done) {
      // No Origin header: same-origin requests, curl, mobile apps.
      if (!origin || ALLOWED_ORIGINS.includes(origin) || (isDev && DEV_ORIGIN.test(origin))) {
        return done(null, true);
      }
      done(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use("/images", express.static(path.join(__dirname, "public/images")));
// Only news media is public; KYC documents in uploads/kyc stay private.
app.use("/uploads/news", express.static(path.join(__dirname, "uploads/news"), { maxAge: "7d" }));

app.get("/", (req, res) => {
  res.json({
    message: "News backend is running",
    database: isMongoReady() ? "mongodb" : "local-json",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    database: isMongoReady() ? "mongodb" : "local-json",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/user", userNewsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/reporter", reporterRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  console.error("Unhandled backend error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

async function startServer() {
  await connectDatabase();
  const server = app.listen(PORT, () => {
    console.log(
      `Server listening on http://localhost:${PORT} (CORS: ${ALLOWED_ORIGINS.join(", ")}${isDev ? " + local/LAN" : ""}, DB: ${
        isMongoReady() ? "MongoDB" : "Local JSON fallback"
      })`
    );
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use. Stop the other server or change PORT in backend/.env.`);
    } else {
      console.error("Server error:", err);
    }
    process.exit(1);
  });
}

startServer();
