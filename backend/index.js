require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const { ensureNewsImages } = require("./src/user/newsStore");
const userNewsRoutes = require("./src/user/newsRoutes");

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

ensureNewsImages();

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use("/images", express.static(path.join(__dirname, "public/images")));

app.get("/", (req, res) => {
  res.json({ message: "News backend is running" });
});

app.use("/api/user", userNewsRoutes);

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT} (CORS: ${FRONTEND_URL})`);
});
