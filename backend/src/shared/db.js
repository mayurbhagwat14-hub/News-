const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "../../data");
const DB_PATH = path.join(DATA_DIR, "news-db.json");
const IMAGES_DIR = path.join(__dirname, "../../public/images/news");

const MAIN_CATEGORIES = [
  { id: "news", label: "News" },
  { id: "my-places", label: "My Places" },
  { id: "arts-entertainment", label: "Arts & Entertainment" },
  { id: "health-lifestyle", label: "Health & Lifestyle" },
  { id: "tech-auto", label: "Tech & Auto" },
  { id: "opinion", label: "Opinion" },
];

// Tabs with a `path` open their own screen instead of filtering the home feed.
const FILTER_TABS = [
  { id: "top-news", label: "Home" },
  { id: "today", label: "Today" },
  { id: "national", label: "National" },
  { id: "state", label: "State" },
  { id: "world", label: "International" },
  { id: "politics", label: "Political" },
  { id: "election", label: "Election" },
  { id: "crime", label: "Crime" },
  { id: "sports", label: "Sports" },
  { id: "cricket", label: "Cricket" },
  { id: "videos", label: "Video News", path: "/user/videos" },
  { id: "stories", label: "Stories", path: "/user/stories" },
  { id: "epaper", label: "E-Paper", path: "/user/epaper" },
  { id: "business", label: "Business" },
  { id: "technology", label: "Technology" },
  { id: "entertainment", label: "Entertainment" },
];

const DEFAULT_LANGUAGES = [
  { code: "en", name: "English", nativeName: "English", enabled: true },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", enabled: true },
  { code: "mr", name: "Marathi", nativeName: "मराठी", enabled: true },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", enabled: false },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", enabled: true },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", enabled: false },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", enabled: false },
];

function createSeedData() {
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

  return {
    mainCategories: MAIN_CATEGORIES,
    filterTabs: FILTER_TABS,
    languages: DEFAULT_LANGUAGES,
    articles: [
      {
        id: "art-101",
        title: "Supreme Court Pulls Up Civic Bodies Over Stray Dog Attacks, Cites Public Safety",
        description:
          "The Supreme Court directed municipal corporations across major metropolitan regions to submit a concrete action plan for humane sterilization, vaccination drives, and public safety measures within four weeks.",
        mainCategory: "news",
        filterCategory: "national",
        categoryLabel: "India",
        imageUrl: "/images/news/supreme-court.svg",
        publishedAt: hoursAgo(1),
        author: "Legal Bureau",
        location: "New Delhi, Delhi",
        state: "Delhi",
        city: "New Delhi",
        latitude: 28.6139,
        longitude: 77.209,
        isFeatured: true,
        isBreaking: true,
        isTopHeadline: false,
        isTrending: true,
        hasVideo: false,
        engagementCount: 342,
        views: 18420,
      },
      {
        id: "art-102",
        title: "Global Climate Accord Reaches Milestone Financing Deal for Clean Grid Transition",
        description:
          "Energy ministers from 42 nations agreed on a blended financing framework to accelerate grid storage and cross-border renewable transmission corridors.",
        mainCategory: "news",
        filterCategory: "world",
        categoryLabel: "World",
        imageUrl: "/images/news/global-summit.svg",
        publishedAt: hoursAgo(2),
        author: "International Desk",
        location: "Geneva, Switzerland",
        state: "Geneva",
        city: "Geneva",
        latitude: 46.2044,
        longitude: 6.1432,
        isFeatured: true,
        isBreaking: false,
        isTopHeadline: false,
        isTrending: true,
        hasVideo: true,
        engagementCount: 218,
        views: 14100,
      },
      {
        id: "art-103",
        title: "Next-Gen Domestic AI Accelerator Chip Enters Commercial Production",
        description:
          "Engineers unveiled a low-power inference processor designed for edge devices, smart mobility, and regional language models.",
        mainCategory: "tech-auto",
        filterCategory: "technology",
        categoryLabel: "Technology",
        imageUrl: "/images/news/ai-chip.svg",
        publishedAt: hoursAgo(4),
        author: "Tech Desk",
        location: "Bengaluru, Karnataka",
        state: "Karnataka",
        city: "Bengaluru",
        latitude: 12.9716,
        longitude: 77.5946,
        isFeatured: true,
        isBreaking: false,
        isTopHeadline: false,
        isTrending: true,
        hasVideo: true,
        engagementCount: 196,
        views: 12950,
      },
      {
        id: "art-104",
        title: "Delhi's Air Quality Improves, AQI Drops Below 180 After Evening Breeze",
        description:
          "Improved wind speeds and strict dust-control enforcement helped bring air quality down to the moderate-to-poor threshold across NCR monitoring stations.",
        mainCategory: "my-places",
        filterCategory: "national",
        categoryLabel: "National",
        imageUrl: "/images/news/india-gate.svg",
        publishedAt: hoursAgo(2),
        author: "Metro Desk",
        location: "New Delhi, Delhi",
        state: "Delhi",
        city: "New Delhi",
        latitude: 28.6139,
        longitude: 77.209,
        isFeatured: false,
        isBreaking: false,
        isTopHeadline: true,
        isTrending: false,
        hasVideo: false,
        engagementCount: 124,
        views: 9800,
      },
      {
        id: "art-105",
        title: "Parliament Session Sees Heated Debate Over Youth Employment Roadmap",
        description:
          "Opposition leaders pressed for faster recruitment across public sector departments while treasury benches highlighted manufacturing job creation.",
        mainCategory: "news",
        filterCategory: "politics",
        categoryLabel: "Politics",
        imageUrl: "/images/news/parliament-briefing.svg",
        publishedAt: hoursAgo(3),
        author: "Political Bureau",
        location: "New Delhi, Delhi",
        state: "Delhi",
        city: "New Delhi",
        latitude: 28.6139,
        longitude: 77.209,
        isFeatured: false,
        isBreaking: false,
        isTopHeadline: true,
        isTrending: false,
        hasVideo: false,
        engagementCount: 89,
        views: 8450,
      },
      {
        id: "art-106",
        title: "Benchmark Indices Rally to Record High on Banking and IT Gains",
        description:
          "Strong quarterly credit growth and steady foreign institutional inflows lifted benchmark equities by over 1.2 percent in afternoon trade.",
        mainCategory: "news",
        filterCategory: "business",
        categoryLabel: "Business",
        imageUrl: "/images/news/markets-rally.svg",
        publishedAt: hoursAgo(5),
        author: "Markets Desk",
        location: "Mumbai, Maharashtra",
        state: "Maharashtra",
        city: "Mumbai",
        latitude: 19.076,
        longitude: 72.8777,
        isFeatured: false,
        isBreaking: false,
        isTopHeadline: true,
        isTrending: true,
        hasVideo: false,
        engagementCount: 147,
        views: 11200,
      },
      {
        id: "art-107",
        title: "Regional Metro Expansion Connects Three Suburban Corridors Ahead of Schedule",
        description:
          "Commuters in eastern and southern suburbs will save up to 40 minutes daily as the elevated interchange opens for trial runs this weekend.",
        mainCategory: "my-places",
        filterCategory: "state",
        categoryLabel: "State",
        imageUrl: "/images/news/india-gate.svg",
        publishedAt: hoursAgo(6),
        author: "State Correspondent",
        location: "Pune, Maharashtra",
        state: "Maharashtra",
        city: "Pune",
        latitude: 18.5204,
        longitude: 73.8567,
        isFeatured: false,
        isBreaking: false,
        isTopHeadline: true,
        isTrending: false,
        hasVideo: false,
        engagementCount: 63,
        views: 6120,
      },
      {
        id: "art-108",
        title: "National Cricket Squad Announces Fresh Pace Attack for Upcoming Test Series",
        description:
          "Selectors rewarded domestic red-ball performers with maiden call-ups ahead of next month's five-match series.",
        mainCategory: "news",
        filterCategory: "sports",
        categoryLabel: "Sports",
        imageUrl: "/images/news/cricket-stadium.svg",
        publishedAt: hoursAgo(4),
        author: "Sports Desk",
        location: "Mumbai, Maharashtra",
        state: "Maharashtra",
        city: "Mumbai",
        latitude: 19.076,
        longitude: 72.8777,
        isFeatured: false,
        isBreaking: false,
        isTopHeadline: false,
        isTrending: true,
        hasVideo: true,
        engagementCount: 275,
        views: 15800,
      },
      {
        id: "art-109",
        title: "Independent Regional Cinema Sweeps National Film Critics Honors",
        description:
          "Storytellers from regional film industries took home top awards for cinematography, sound design, and original screenplay.",
        mainCategory: "arts-entertainment",
        filterCategory: "entertainment",
        categoryLabel: "Entertainment",
        imageUrl: "/images/news/cinema-stage.svg",
        publishedAt: hoursAgo(7),
        author: "Culture Desk",
        location: "Chennai, Tamil Nadu",
        state: "Tamil Nadu",
        city: "Chennai",
        latitude: 13.0827,
        longitude: 80.2707,
        isFeatured: false,
        isBreaking: false,
        isTopHeadline: false,
        isTrending: true,
        hasVideo: false,
        engagementCount: 112,
        views: 9210,
      },
      {
        id: "art-110",
        title: "Preventive Sleep Clinics Expand Across Tier-2 Cities Amid Lifestyle Shifts",
        description:
          "Doctors highlight early screening for sleep apnea and circadian health as wearable diagnostics become more accessible.",
        mainCategory: "health-lifestyle",
        filterCategory: "national",
        categoryLabel: "Health",
        imageUrl: "/images/news/global-summit.svg",
        publishedAt: hoursAgo(8),
        author: "Health Desk",
        location: "Hyderabad, Telangana",
        state: "Telangana",
        city: "Hyderabad",
        latitude: 17.385,
        longitude: 78.4867,
        isFeatured: false,
        isBreaking: false,
        isTopHeadline: false,
        isTrending: false,
        hasVideo: false,
        engagementCount: 54,
        views: 4980,
      },
      {
        id: "art-111",
        title: "Opinion: Why Urban Public Transit Needs Last-Mile Micro-Mobility",
        description:
          "Integrating shaded walkways, cycle lanes, and electric shuttles around metro stations can double ridership within two years.",
        mainCategory: "opinion",
        filterCategory: "business",
        categoryLabel: "Opinion",
        imageUrl: "/images/news/markets-rally.svg",
        publishedAt: hoursAgo(9),
        author: "Editorial Board",
        location: "Ahmedabad, Gujarat",
        state: "Gujarat",
        city: "Ahmedabad",
        latitude: 23.0225,
        longitude: 72.5714,
        isFeatured: false,
        isBreaking: false,
        isTopHeadline: false,
        isTrending: false,
        hasVideo: false,
        engagementCount: 78,
        views: 5400,
      },
    ],
    notifications: [
      {
        id: "notif-1",
        title: "Breaking: Supreme Court issues directive on civic safety",
        articleId: "art-101",
        createdAt: hoursAgo(1),
        read: false,
      },
      {
        id: "notif-2",
        title: "Delhi AQI improves below 180 across monitoring stations",
        articleId: "art-104",
        createdAt: hoursAgo(2),
        read: false,
      },
      {
        id: "notif-3",
        title: "Markets close at fresh record high led by banking stocks",
        articleId: "art-106",
        createdAt: hoursAgo(5),
        read: true,
      },
    ],
    bookmarkedIds: ["art-101"],
  };
}

function ensureNewsImages() {
  fs.mkdirSync(IMAGES_DIR, { recursive: true });

  const illustrations = {
    "supreme-court.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4e8ef7"/><stop offset="100%" stop-color="#c9e2ff"/></linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#sky)"/>
      <rect y="390" width="800" height="110" fill="#2c5f2d"/>
      <rect x="220" y="210" width="360" height="180" fill="#d96b43"/>
      <rect x="250" y="180" width="300" height="35" fill="#f2e6d8"/>
      <path d="M310 180 C310 90, 490 90, 490 180 Z" fill="#ffffff"/>
      <rect x="396" y="65" width="8" height="35" fill="#c79b3b"/>
      <rect x="260" y="235" width="30" height="155" fill="#f7efe5"/>
      <rect x="325" y="235" width="30" height="155" fill="#f7efe5"/>
      <rect x="445" y="235" width="30" height="155" fill="#f7efe5"/>
      <rect x="510" y="235" width="30" height="155" fill="#f7efe5"/>
      <path d="M365 390 V285 C365 255, 435 255, 435 285 V390 Z" fill="#3a261e"/>
      <circle cx="110" cy="360" r="85" fill="#214e22"/>
      <circle cx="690" cy="355" r="95" fill="#214e22"/>
    </svg>`,
    "india-gate.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <defs>
        <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5d6be0"/><stop offset="60%" stop-color="#f29b76"/><stop offset="100%" stop-color="#ffd584"/></linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#dusk)"/>
      <circle cx="400" cy="340" r="95" fill="#fff2b2" opacity="0.85"/>
      <rect y="405" width="800" height="95" fill="#463730"/>
      <path d="M270 140 H530 V405 H455 V275 C455 215, 345 215, 345 275 V405 H270 Z" fill="#b8764a"/>
      <rect x="255" y="122" width="290" height="22" fill="#9c5d37"/>
      <rect x="285" y="102" width="230" height="20" fill="#874c2b"/>
    </svg>`,
    "parliament-briefing.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <rect width="800" height="500" fill="#dbe7f6"/>
      <rect y="360" width="800" height="140" fill="#1e3a5f"/>
      <circle cx="400" cy="185" r="70" fill="#e6b89c"/>
      <path d="M340 165 C345 105, 455 105, 460 165 C435 140, 365 140, 340 165 Z" fill="#2b2d42"/>
      <path d="M250 365 C255 270, 545 270, 550 365 Z" fill="#ffffff"/>
      <path d="M365 280 L400 345 L435 280 Z" fill="#0645D8"/>
      <rect x="330" y="360" width="140" height="60" rx="8" fill="#0d2547"/>
    </svg>`,
    "global-summit.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <defs>
        <linearGradient id="gbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#062863"/><stop offset="100%" stop-color="#0a58ca"/></linearGradient>
      </defs>
      <rect width="800" height="500" fill="url(#gbg)"/>
      <circle cx="400" cy="240" r="145" fill="#1b75ff" opacity="0.35"/>
      <circle cx="400" cy="240" r="115" fill="none" stroke="#66b2ff" stroke-width="4"/>
      <ellipse cx="400" cy="240" rx="58" ry="115" fill="none" stroke="#66b2ff" stroke-width="3"/>
      <line x1="285" y1="240" x2="515" y2="240" stroke="#66b2ff" stroke-width="3"/>
      <line x1="305" y1="185" x2="495" y2="185" stroke="#66b2ff" stroke-width="2"/>
      <line x1="305" y1="295" x2="495" y2="295" stroke="#66b2ff" stroke-width="2"/>
    </svg>`,
    "markets-rally.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <rect width="800" height="500" fill="#0b1f3a"/>
      <polyline points="60,390 180,330 280,350 400,235 510,260 630,145 740,105" fill="none" stroke="#00d084" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      <polygon points="60,390 180,330 280,350 400,235 510,260 630,145 740,105 740,450 60,450" fill="#00d084" opacity="0.16"/>
      <circle cx="740" cy="105" r="12" fill="#00d084"/>
    </svg>`,
    "ai-chip.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <rect width="800" height="500" fill="#09152e"/>
      <rect x="275" y="125" width="250" height="250" rx="28" fill="#12306b" stroke="#00bfff" stroke-width="6"/>
      <rect x="330" y="180" width="140" height="140" rx="14" fill="#0645D8"/>
      <circle cx="400" cy="250" r="32" fill="#00bfff"/>
      <g stroke="#00bfff" stroke-width="6">
        <line x1="330" y1="80" x2="330" y2="125"/><line x1="400" y1="80" x2="400" y2="125"/><line x1="470" y1="80" x2="470" y2="125"/>
        <line x1="330" y1="375" x2="330" y2="420"/><line x1="400" y1="375" x2="400" y2="420"/><line x1="470" y1="375" x2="470" y2="420"/>
      </g>
    </svg>`,
    "cricket-stadium.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <rect width="800" height="500" fill="#102a5c"/>
      <ellipse cx="400" cy="340" rx="340" ry="120" fill="#2e8b57" stroke="#ffffff" stroke-width="5"/>
      <rect x="375" y="290" width="50" height="95" fill="#d9b382"/>
      <circle cx="140" cy="95" r="24" fill="#fff7cc"/>
      <circle cx="660" cy="95" r="24" fill="#fff7cc"/>
    </svg>`,
    "cinema-stage.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
      <rect width="800" height="500" fill="#240b36"/>
      <polygon points="150,0 420,500 220,500" fill="#ffcf56" opacity="0.18"/>
      <polygon points="650,0 580,500 380,500" fill="#00bfff" opacity="0.18"/>
      <circle cx="400" cy="245" r="85" fill="#e50918" opacity="0.85"/>
      <polygon points="375,205 375,285 445,245" fill="#ffffff"/>
    </svg>`,
  };

  for (const [filename, svg] of Object.entries(illustrations)) {
    const filePath = path.join(IMAGES_DIR, filename);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, svg, "utf8");
    }
  }
}

function initDb() {
  ensureNewsImages();
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(createSeedData(), null, 2), "utf8");
  }
}

function readDb() {
  initDb();
  const raw = fs.readFileSync(DB_PATH, "utf8");
  const parsed = JSON.parse(raw);
  parsed.filterTabs = FILTER_TABS; // tabs are defined in code, not stored data
  // Ensure existing DB records have state/city and languages fields
  let migrated = false;
  if (!Array.isArray(parsed.languages) || parsed.languages.length === 0) {
    parsed.languages = DEFAULT_LANGUAGES;
    migrated = true;
  }
  parsed.articles = (parsed.articles || []).map((art) => {
    if (art.state && art.city && art.language) return art;
    migrated = true;
    const parts = String(art.location || "New Delhi, Delhi").split(",").map((s) => s.trim());
    return {
      ...art,
      city: art.city || parts[0] || "New Delhi",
      state: art.state || parts[1] || parts[0] || "Delhi",
      language: art.language || "en",
    };
  });
  if (migrated) writeDb(parsed);
  return parsed;
}

function writeDb(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tempPath, DB_PATH);
}

module.exports = {
  initDb,
  readDb,
  writeDb,
  createSeedData,
  FILTER_TABS,
};
