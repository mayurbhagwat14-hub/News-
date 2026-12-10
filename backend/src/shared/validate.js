const text = (value, max = 200) => String(value ?? "").trim().slice(0, max);

// Only web links or our own bundled images (blocks javascript: and data: URLs).
const isSafeUrl = (value) => /^https?:\/\/\S+$/i.test(value) || value.startsWith("/images/");

module.exports = { text, isSafeUrl };
