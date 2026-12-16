// Categories a reporter can pick when uploading news.
// `section` is the home-screen main category the story is listed under.
const NEWS_CATEGORIES = [
  { id: "state", label: "State", section: "news" },
  { id: "local", label: "City / Local", section: "my-places" },
  { id: "national", label: "National", section: "news" },
  { id: "world", label: "International", section: "news" },
  { id: "politics", label: "Political", section: "news" },
  { id: "election", label: "Election", section: "news" },
  { id: "crime", label: "Crime", section: "news" },
  { id: "accident", label: "Accident", section: "news" },
  { id: "business", label: "Business", section: "news" },
  { id: "agriculture", label: "Agriculture", section: "news" },
  { id: "jobs", label: "Jobs & Education", section: "news" },
  { id: "weather", label: "Weather", section: "news" },
  { id: "sports", label: "Sports", section: "news" },
  { id: "cricket", label: "Cricket", section: "news" },
  { id: "health", label: "Health", section: "health-lifestyle" },
  { id: "lifestyle", label: "Lifestyle", section: "health-lifestyle" },
  { id: "religion", label: "Religion", section: "news" },
  { id: "entertainment", label: "Entertainment", section: "arts-entertainment" },
  { id: "technology", label: "Technology", section: "tech-auto" },
  { id: "auto", label: "Auto", section: "tech-auto" },
];

const SOURCES = ["eyewitness", "official", "police", "hospital", "press-release", "social-media", "other"];

const findCategory = (id) => NEWS_CATEGORIES.find((c) => c.id === id);

module.exports = { NEWS_CATEGORIES, SOURCES, findCategory };
