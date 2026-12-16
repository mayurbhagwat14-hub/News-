// Photo / video files picked from the gallery for a news submission.
// Saved in uploads/news (served publicly at /uploads/news) and returned as a URL
// that goes into the submission's imageUrl / videoUrl.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const UPLOAD_DIR = path.join(__dirname, "../../uploads/news");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const IMAGE_TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif" };
const VIDEO_TYPES = { "video/mp4": ".mp4", "video/webm": ".webm", "video/quicktime": ".mov", "video/3gpp": ".3gp" };
const IMAGE_MAX = 10 * 1024 * 1024;
const VIDEO_MAX = 100 * 1024 * 1024;

const extFor = (mime) => IMAGE_TYPES[mime] || VIDEO_TYPES[mime];

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${extFor(file.mimetype)}`),
  }),
  limits: { fileSize: VIDEO_MAX, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!extFor(file.mimetype)) {
      return cb(Object.assign(new Error("Only photos (JPG, PNG, WEBP, GIF) or videos (MP4, WEBM, MOV, 3GP) are allowed"), { status: 400 }));
    }
    cb(null, true);
  },
});

/** POST handler (after auth): accepts one "file" field and answers { url, kind }. */
function uploadMedia(req, res) {
  upload.single("file")(req, res, (err) => {
    if (err) {
      const message = err.code === "LIMIT_FILE_SIZE" ? "Video must be under 100 MB" : err.message;
      return res.status(400).json({ error: message });
    }
    const file = req.file;
    if (!file) return res.status(400).json({ error: "Choose a photo or video to upload" });

    const kind = IMAGE_TYPES[file.mimetype] ? "image" : "video";
    if (kind === "image" && file.size > IMAGE_MAX) {
      fs.rm(file.path, { force: true }, () => {});
      return res.status(400).json({ error: "Photo must be under 10 MB" });
    }

    const origin = (process.env.UPLOAD_REMOTE_ORIGIN || `${req.protocol}://${req.get("host")}`).replace(/\/+$/, "");
    res.status(201).json({ url: `${origin}/uploads/news/${file.filename}`, kind });
  });
}

module.exports = { uploadMedia, UPLOAD_DIR };
