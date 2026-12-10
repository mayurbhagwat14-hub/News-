const mongoose = require("mongoose");

const bookmarkSchema = new mongoose.Schema(
  {
    articleId: { type: String, required: true, unique: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bookmark", bookmarkSchema);
