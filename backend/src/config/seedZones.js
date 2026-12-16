// Seeds zones that cover all of India: the mainland (with J&K, Ladakh and the North East),
// plus Andaman & Nicobar and Lakshadweep. Safe to run again: existing zones are updated, not duplicated.
// Usage: npm run seed:zones
require("dotenv").config();
const mongoose = require("mongoose");
const { connectDatabase } = require("./database");
const store = require("../shared/store");
const { cleanCoordinates, detectZone } = require("../shared/zoneGeo");

const { ZONES } = require("./defaultZones");

// Spot checks: every one of these must land in the expected zone.
const CHECKS = [
  ["Delhi", 28.61, 77.21, "India"], ["Mumbai", 19.08, 72.88, "India"], ["Kolkata", 22.57, 88.36, "India"],
  ["Chennai", 13.08, 80.27, "India"], ["Bengaluru", 12.97, 77.59, "India"], ["Srinagar", 34.08, 74.8, "India"],
  ["Leh", 34.15, 77.58, "India"], ["Guwahati", 26.14, 91.74, "India"], ["Agartala", 23.83, 91.28, "India"],
  ["Imphal", 24.82, 93.94, "India"], ["Itanagar", 27.08, 93.61, "India"], ["Thiruvananthapuram", 8.52, 76.94, "India"],
  ["Kanyakumari", 8.08, 77.54, "India"], ["Kochi", 9.93, 76.27, "India"], ["Kozhikode", 11.25, 75.78, "India"], ["Mangaluru", 12.87, 74.84, "India"], ["Bhuj", 23.24, 69.67, "India"], ["Jaisalmer", 26.92, 70.91, "India"],
  ["Amritsar", 31.63, 74.87, "India"], ["Fazilka", 30.4, 74.03, "India"], ["Gangtok", 27.33, 88.61, "India"], ["Shillong", 25.58, 91.89, "India"], ["Aizawl", 23.73, 92.72, "India"],
  ["Port Blair", 11.62, 92.73, "Andaman & Nicobar"], ["Kavaratti", 10.57, 72.64, "Lakshadweep"],
];

async function run() {
  const mongo = await connectDatabase();
  console.log(`Using ${mongo ? "MongoDB" : "local JSON"} storage`);

  for (const zone of ZONES) {
    if (!cleanCoordinates(zone.coordinates)) throw new Error(`Invalid outline for ${zone.name}`);
    const data = { ...zone, country: "India", unit: "kilometer", isActive: true };
    const existing = (await store.list("zones")).find((z) => z.name.toLowerCase() === zone.name.toLowerCase());
    if (existing) {
      await store.update("zones", existing.id, data);
      console.log(`Updated zone: ${zone.name}`);
    } else {
      await store.insert("zones", data);
      console.log(`Created zone: ${zone.name}`);
    }
  }

  let failed = 0;
  for (const [city, lat, lng, expected] of CHECKS) {
    const got = (await detectZone(lat, lng))?.name;
    if (got !== expected) {
      failed++;
      console.warn(`  ✗ ${city}: expected ${expected}, got ${got || "no zone"}`);
    }
  }
  console.log(failed ? `${failed} spot check(s) failed` : `All ${CHECKS.length} spot checks passed`);

  if (mongo) await mongoose.disconnect();
  if (failed) process.exitCode = 1;
}

run().catch((err) => {
  console.error("Zone seed failed:", err);
  process.exit(1);
});
