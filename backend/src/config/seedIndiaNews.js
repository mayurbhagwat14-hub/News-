// Seeds one local story for every Indian state and union territory, posted by one user,
// so the feed and the "My Places" tab have news wherever in India the reader is.
// Each story is stored like an admin-approved user submission: an approved submission + its article.
//
//   npm run seed:india                 -> posts as the KYC-verified user (or the first user)
//   npm run seed:india -- 8766556836   -> posts as the user with this phone number
//
// Safe to re-run: ids are fixed, so existing stories are left as they are.
require("dotenv").config();
const dns = require("dns");
const mongoose = require("mongoose");
const Article = require("../models/Article");
const Language = require("../models/Language");
const { users: User, zones: Zone, submissions: Submission } = require("../models/Portal");
const { findCategory } = require("../shared/categories");

const IMG = {
  politics: "/images/news/parliament-briefing.svg",
  courts: "/images/news/supreme-court.svg",
  business: "/images/news/markets-rally.svg",
  tech: "/images/news/ai-chip.svg",
  sports: "/images/news/cricket-stadium.svg",
  culture: "/images/news/cinema-stage.svg",
  city: "/images/news/india-gate.svg",
  general: "/images/news/global-summit.svg",
};

// [state, district/city, lat, lng, category, image, language, title, description, tags]
const STORIES = [
  ["Andhra Pradesh", "Visakhapatnam", 17.6868, 83.2185, "state", IMG.city, "en",
    "Visakhapatnam beach road gets new cycle track and night lighting",
    "The municipal corporation opened a 6 km cycle track along the beach road with new LED lighting and rest points. Officials said the stretch will be closed to heavy vehicles on Sunday mornings for walkers and cyclists.",
    ["vizag", "civic"]],
  ["Arunachal Pradesh", "Itanagar", 27.0844, 93.6053, "weather", IMG.general, "en",
    "Heavy rain alert for Itanagar and nearby hill districts",
    "The weather office has issued a heavy rain alert for the next 48 hours. The district administration asked residents in landslide-prone areas to stay alert and avoid travel on hill roads at night.",
    ["rain", "alert"]],
  ["Assam", "Guwahati", 26.1445, 91.7362, "agriculture", IMG.business, "en",
    "Tea gardens around Guwahati report better second flush this season",
    "Growers say timely showers improved leaf quality in the second flush. Small tea growers' groups are planning a buyers' meet next month to get better prices at the auction centre.",
    ["tea", "farmers"]],
  ["Bihar", "Patna", 25.5941, 85.1376, "jobs", IMG.general, "hi",
    "पटना में युवाओं के लिए तीन दिन का रोजगार मेला शुरू",
    "शहर के गांधी मैदान के पास तीन दिन का रोजगार मेला शुरू हुआ है। आयोजकों के अनुसार 40 से ज्यादा कंपनियां आईटी, रिटेल और मैन्युफैक्चरिंग में भर्ती कर रही हैं। उम्मीदवार अपना बायोडाटा और पहचान पत्र साथ लाएं।",
    ["रोजगार", "पटना"]],
  ["Chhattisgarh", "Raipur", 21.2514, 81.6296, "agriculture", IMG.business, "hi",
    "रायपुर मंडी में धान की खरीदी तेज, किसानों की लंबी कतारें",
    "धान खरीदी केंद्रों पर इस हफ्ते आवक बढ़ी है। मंडी प्रशासन ने टोकन व्यवस्था लागू की है ताकि किसानों को घंटों इंतजार न करना पड़े। भुगतान सीधे बैंक खाते में भेजा जा रहा है।",
    ["धान", "मंडी"]],
  ["Goa", "Panaji", 15.4909, 73.8278, "lifestyle", IMG.culture, "en",
    "Panaji gears up for year-end festival season with heritage walks",
    "Tourism volunteers have started free heritage walks through Fontainhas every weekend. Traffic police announced parking changes near the riverfront for the festival weeks.",
    ["goa", "tourism"]],
  ["Gujarat", "Ahmedabad", 23.0225, 72.5714, "business", IMG.business, "en",
    "Ahmedabad textile units see rise in export orders",
    "Textile traders in the city report a steady rise in export orders for cotton fabric. Industry groups said they need more skilled workers and are partnering with local ITIs for short training courses.",
    ["textile", "exports"]],
  ["Haryana", "Gurugram", 28.4595, 77.0266, "technology", IMG.tech, "en",
    "Gurugram startups host open demo day for students",
    "More than 30 startups showed their products at an open demo day for college students. Organisers said internships were offered on the spot in software, design and sales roles.",
    ["startups", "students"]],
  ["Himachal Pradesh", "Shimla", 31.1048, 77.1734, "weather", IMG.general, "en",
    "Shimla sees first snowfall of the season, tourists advised caution",
    "Light snowfall in the upper reaches brought tourists to the Ridge. Police advised drivers to use chains on higher roads and to check road status before travelling beyond Kufri.",
    ["snow", "tourism"]],
  ["Jharkhand", "Ranchi", 23.3441, 85.3096, "sports", IMG.sports, "hi",
    "रांची में अंतर-जिला हॉकी टूर्नामेंट का आगाज",
    "मोरहाबादी स्टेडियम में अंतर-जिला हॉकी टूर्नामेंट शुरू हुआ। 24 जिलों की टीमें हिस्सा ले रही हैं। चयनकर्ता अच्छे खिलाड़ियों को राज्य टीम के कैंप के लिए चुनेंगे।",
    ["हॉकी", "खेल"]],
  ["Karnataka", "Bengaluru", 12.9716, 77.5946, "local", IMG.city, "en",
    "Bengaluru metro extends late-night service on weekends",
    "Metro trains will run till midnight on Fridays and Saturdays on a trial basis. Officials will review ridership after a month before making the timing permanent.",
    ["metro", "bengaluru"]],
  ["Kerala", "Kochi", 9.9312, 76.2673, "health", IMG.general, "en",
    "Kochi hospitals start free health camps in coastal wards",
    "Weekly health camps will offer free check-ups for blood pressure, diabetes and eye problems in fishing villages. Volunteers will help elderly residents register on site.",
    ["health", "camp"]],
  ["Madhya Pradesh", "Bhopal", 23.2599, 77.4126, "local", IMG.city, "hi",
    "भोपाल में बड़ी झील किनारे सफाई अभियान, सैकड़ों लोग जुड़े",
    "रविवार सुबह बड़ी झील के किनारे सफाई अभियान चलाया गया। नगर निगम के साथ छात्रों और स्थानीय संगठनों ने प्लास्टिक कचरा हटाया। हर महीने ऐसा अभियान चलाने की योजना है।",
    ["भोपाल", "स्वच्छता"]],
  ["Maharashtra", "Mumbai", 19.076, 72.8777, "business", IMG.business, "en",
    "Mumbai small traders welcome new single-window licence portal",
    "Shop owners can now apply for trade licences and renewals on one portal. Traders' associations said the process now takes days instead of weeks, and asked for help desks in each ward.",
    ["mumbai", "traders"]],
  ["Manipur", "Imphal", 24.817, 93.9368, "lifestyle", IMG.culture, "en",
    "Imphal artisans showcase handloom at week-long expo",
    "Weavers from across the valley are displaying handloom shawls and phanek at the expo. Organisers said online orders have also opened for buyers outside the state.",
    ["handloom", "artisans"]],
  ["Meghalaya", "Shillong", 25.5788, 91.8933, "entertainment", IMG.culture, "en",
    "Shillong hosts weekend music festival for local bands",
    "Twenty local bands will perform at the two-day music festival. Entry is free for students with ID cards, and shuttle buses will run from Police Bazaar.",
    ["music", "festival"]],
  ["Mizoram", "Aizawl", 23.7271, 92.7176, "sports", IMG.sports, "en",
    "Aizawl football league enters final week",
    "The city football league is in its final week with four teams still in the race. Fans are expected to fill the stadium for the final on Saturday evening.",
    ["football", "league"]],
  ["Nagaland", "Kohima", 25.6751, 94.1086, "lifestyle", IMG.culture, "en",
    "Kohima prepares for cultural festival, homestays fully booked",
    "Homestays around Kohima report full bookings ahead of the cultural festival. The district administration has added extra buses and medical teams for visitors.",
    ["festival", "culture"]],
  ["Odisha", "Bhubaneswar", 20.2961, 85.8245, "jobs", IMG.general, "en",
    "Bhubaneswar colleges announce free coaching for competitive exams",
    "Five colleges will run free evening coaching for students preparing for government job exams. Registration is open online till the end of the month.",
    ["education", "exams"]],
  ["Punjab", "Ludhiana", 30.901, 75.8573, "agriculture", IMG.business, "en",
    "Ludhiana farmers try direct seeding to save water",
    "More farmers are trying direct seeding of rice this year to cut water use. Agriculture university experts are holding village meetings to explain the method.",
    ["farming", "water"]],
  ["Rajasthan", "Jaipur", 26.9124, 75.7873, "local", IMG.city, "hi",
    "जयपुर के परकोटे में नई पार्किंग व्यवस्था लागू",
    "पुराने शहर में जाम कम करने के लिए नई पार्किंग व्यवस्था शुरू की गई है। बाजारों के पास तय जगहों पर ही गाड़ियां खड़ी होंगी और ई-रिक्शा के लिए अलग स्टैंड बनाए गए हैं।",
    ["जयपुर", "ट्रैफिक"]],
  ["Sikkim", "Gangtok", 27.3389, 88.6065, "weather", IMG.general, "en",
    "Gangtok roads reopen after landslide clearance",
    "Road teams cleared the landslide debris and traffic has resumed on the main highway. Travellers have been asked to start early and avoid driving after dark.",
    ["landslide", "roads"]],
  ["Tamil Nadu", "Chennai", 13.0827, 80.2707, "local", IMG.city, "en",
    "Chennai corporation speeds up storm water drain work before rains",
    "Work on storm water drains in low-lying areas is being completed in shifts. Residents can report waterlogging on the corporation helpline, which will run round the clock.",
    ["chennai", "monsoon"]],
  ["Telangana", "Hyderabad", 17.385, 78.4867, "technology", IMG.tech, "en",
    "Hyderabad hosts free coding bootcamp for government school students",
    "A month-long coding bootcamp has started for students of government schools. Volunteers from tech companies will teach basics of programming and web design.",
    ["coding", "students"]],
  ["Tripura", "Agartala", 23.8315, 91.2868, "state", IMG.general, "en",
    "Agartala gets new bus routes connecting outer wards",
    "Five new city bus routes will connect outer wards to the main market and hospital. Fares remain unchanged, and monthly passes are available for students.",
    ["transport", "buses"]],
  ["Uttar Pradesh", "Lucknow", 26.8467, 80.9462, "state", IMG.city, "hi",
    "लखनऊ में गोमती रिवरफ्रंट पर शाम को लगेगा फूड फेस्टिवल",
    "गोमती रिवरफ्रंट पर इस हफ्ते से शाम का फूड फेस्टिवल शुरू होगा। स्थानीय विक्रेताओं को स्टॉल मुफ्त दिए गए हैं। सुरक्षा और साफ-सफाई के लिए अतिरिक्त स्टाफ तैनात रहेगा।",
    ["लखनऊ", "फूड"]],
  ["Uttarakhand", "Dehradun", 30.3165, 78.0322, "weather", IMG.general, "hi",
    "देहरादून और मसूरी में ठंड बढ़ी, सुबह घना कोहरा",
    "पहाड़ों में ठंड बढ़ने के साथ सुबह घना कोहरा छा रहा है। प्रशासन ने वाहन चालकों से धीमी गति से चलने और फॉग लाइट इस्तेमाल करने की अपील की है।",
    ["ठंड", "कोहरा"]],
  ["West Bengal", "Kolkata", 22.5726, 88.3639, "entertainment", IMG.culture, "en",
    "Kolkata book fair dates announced, special pavilion for young writers",
    "Organisers announced the dates for this year's book fair with a special pavilion for first-time writers. School groups get free entry on weekdays.",
    ["books", "kolkata"]],
  // Union territories
  ["Andaman & Nicobar", "Port Blair", 11.6234, 92.7265, "state", IMG.general, "en",
    "Port Blair adds extra ferry trips for the holiday season",
    "The shipping department added extra ferry trips to Havelock and Neil Island. Tickets can be booked online and at the harbour counter.",
    ["ferry", "islands"]],
  ["Chandigarh", "Chandigarh", 30.7333, 76.7794, "sports", IMG.sports, "en",
    "Chandigarh opens new public sports complex in Sector 42",
    "The new complex has courts for badminton, basketball and a swimming pool. Monthly memberships are open for residents at subsidised rates.",
    ["sports", "complex"]],
  ["Dadra & Nagar Haveli and Daman & Diu", "Daman", 20.3974, 72.8328, "state", IMG.general, "en",
    "Daman beachfront cleanup draws students and fishermen",
    "Students and fishing communities joined hands to clean the beachfront. The administration installed new waste bins along the promenade.",
    ["cleanup", "beach"]],
  ["Delhi", "New Delhi", 28.6139, 77.209, "local", IMG.city, "hi",
    "दिल्ली में प्रदूषण कम करने के लिए सड़कों पर पानी का छिड़काव",
    "बढ़ते प्रदूषण को देखते हुए प्रमुख सड़कों पर पानी का छिड़काव बढ़ाया गया है। लोगों से निजी वाहनों के बजाय मेट्रो और बसों का इस्तेमाल करने की अपील की गई है।",
    ["दिल्ली", "प्रदूषण"]],
  ["Jammu & Kashmir", "Srinagar", 34.0837, 74.7973, "weather", IMG.general, "en",
    "Srinagar shivers as night temperature drops below zero",
    "Night temperatures dropped below freezing in Srinagar. Water supply teams are on alert for frozen pipes, and shikara owners report fewer evening rides.",
    ["cold", "kashmir"]],
  ["Ladakh", "Leh", 34.1526, 77.5771, "state", IMG.general, "en",
    "Leh solar project brings steady power to remote villages",
    "Small solar plants have brought steady electricity to several remote villages near Leh. Residents say schools and health centres can now run through the winter.",
    ["solar", "power"]],
  ["Lakshadweep", "Kavaratti", 10.5593, 72.6358, "health", IMG.general, "en",
    "Kavaratti hospital gets telemedicine link to mainland specialists",
    "Patients in Kavaratti can now consult mainland specialists by video. Doctors said this will reduce the need for long trips for routine check-ups.",
    ["telemedicine", "health"]],
  ["Puducherry", "Puducherry", 11.9416, 79.8083, "lifestyle", IMG.culture, "en",
    "Puducherry promenade to go car-free on Sunday evenings",
    "The beach promenade will be closed to vehicles on Sunday evenings for walkers and street performers. Parking will be available at the old port area.",
    ["promenade", "puducherry"]],
];

const slug = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function pickUser(phone) {
  if (phone) return User.findOne({ phone }).lean();
  return (await User.findOne({ kycStatus: "verified" }).lean()) || User.findOne().sort({ createdAt: 1 }).lean();
}

async function run() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set in backend/.env");
  if (uri.startsWith("mongodb+srv://")) dns.setServers(["8.8.8.8", "1.1.1.1"]);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  const user = await pickUser(process.argv[2]);
  if (!user) throw new Error("No user found. Sign up a user in the app first (or pass a phone number).");

  const zones = await Zone.find().lean();
  const zoneId = (name) => zones.find((z) => z.name === name)?.id || "";
  const mainlandZone = zoneId("India");
  const zoneFor = (state) =>
    state === "Andaman & Nicobar" || state === "Lakshadweep" ? zoneId(state) || mainlandZone : mainlandZone;

  const hindiOn = await Language.exists({ code: "hi", enabled: true });
  if (!hindiOn) console.warn("Hindi is not enabled in Languages: Hindi stories will be hidden until it is.");

  let added = 0;
  const now = Date.now();
  for (const [i, s] of STORIES.entries()) {
    const [state, district, latitude, longitude, category, imageUrl, language, title, description, tags] = s;
    const key = slug(state);
    const articleId = `art-seed-${key}`;
    const cat = findCategory(category);
    // Spread over the last 2 days, newest first, so some stories land in "Today".
    const publishedAt = new Date(now - i * 80 * 60 * 1000).toISOString();
    const zid = zoneFor(state);

    const article = {
      id: articleId,
      title,
      description,
      mainCategory: cat?.section || "news",
      filterCategory: category,
      categoryLabel: cat?.label || "News",
      contentType: "article",
      imageUrl,
      videoUrl: "",
      hasVideo: false,
      publishedAt,
      author: user.name || "Citizen Reporter",
      reporterId: "",
      userId: user.id,
      zoneId: zid,
      language,
      state,
      district,
      city: district,
      location: `${district}, ${state}`,
      latitude,
      longitude,
      summary: description.split(/[.।]/)[0].trim(),
      tags,
      place: district,
      source: "eyewitness",
      isFeatured: i < 5,
      isBreaking: false,
      isTopHeadline: true,
      isTrending: i % 4 === 0,
      engagementCount: 0,
      views: 50 + ((i * 37) % 400),
      likes: (i * 7) % 60,
    };

    const res = await Article.updateOne({ id: articleId }, { $setOnInsert: article }, { upsert: true });
    if (res.upsertedCount) added++;

    await Submission.updateOne(
      { id: `sub-seed-${key}` },
      {
        $setOnInsert: {
          id: `sub-seed-${key}`,
          createdAt: publishedAt,
          source: "user",
          reporterId: "",
          userId: user.id,
          zoneId: zid,
          title,
          description,
          contentType: "article",
          filterCategory: category,
          priority: "normal",
          summary: article.summary,
          tags,
          place: district,
          newsSource: "eyewitness",
          declared: true,
          language,
          state,
          district,
          imageUrl,
          videoUrl: "",
          status: "approved",
          adminNote: "",
          articleId,
        },
      },
      { upsert: true }
    );
  }

  const total = await Article.countDocuments();
  console.log(
    `Posted as "${user.name}" (${user.id}): ${added} new of ${STORIES.length} stories across all states/UTs. Total articles: ${total}.`
  );
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("India news seed failed:", err.message);
  process.exit(1);
});
