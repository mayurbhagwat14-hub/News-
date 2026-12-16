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
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

app.use(
  cors({
    origin: FRONTEND_URL,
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
      `Server listening on http://localhost:${PORT} (CORS: ${FRONTEND_URL}, DB: ${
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
