// Zone geometry: a zone is a polygon of {latitude, longitude} points drawn by the admin.
const store = require("./store");

const BUFFER_KM = 10; // points this close to a zone's edge still count as inside it

const toNumber = (v) => {
  const n = typeof v === "number" ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function distToSegmentKm(pLat, pLng, aLat, aLng, bLat, bLng) {
  const l2 = (bLat - aLat) ** 2 + (bLng - aLng) ** 2;
  if (l2 === 0) return haversineKm(pLat, pLng, aLat, aLng);
  const t = Math.max(0, Math.min(1, ((pLat - aLat) * (bLat - aLat) + (pLng - aLng) * (bLng - aLng)) / l2));
  return haversineKm(pLat, pLng, aLat + t * (bLat - aLat), aLng + t * (bLng - aLng));
}

function distToPolygonKm(lat, lng, polygon) {
  let min = Infinity;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const d = distToSegmentKm(lat, lng, polygon[j].latitude, polygon[j].longitude, polygon[i].latitude, polygon[i].longitude);
    if (d < min) min = d;
  }
  return min;
}

/** Ray-casting point-in-polygon. */
function isInsidePolygon(lat, lng, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].longitude, yi = polygon[i].latitude;
    const xj = polygon[j].longitude, yj = polygon[j].latitude;
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Clean and validate polygon points from a request. Returns null when invalid. */
function cleanCoordinates(raw) {
  if (!Array.isArray(raw)) return null;
  const points = raw
    .map((p) => ({ latitude: toNumber(p?.latitude ?? p?.lat), longitude: toNumber(p?.longitude ?? p?.lng) }))
    .filter((p) => p.latitude !== null && p.longitude !== null && Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180);
  return points.length >= 3 && points.length === raw.length && points.length <= 50 ? points : null;
}

/**
 * Find the active zone for a point: exact polygon match first,
 * then the nearest zone within BUFFER_KM of its edge.
 */
async function detectZone(lat, lng) {
  const la = toNumber(lat);
  const ln = toNumber(lng);
  if (la === null || ln === null) return null;

  const zones = (await store.list("zones", { isActive: true })).filter((z) => z.coordinates?.length >= 3);
  const exact = zones.find((z) => isInsidePolygon(la, ln, z.coordinates));
  if (exact) return exact;

  let closest = null;
  let best = BUFFER_KM;
  for (const z of zones) {
    const d = distToPolygonKm(la, ln, z.coordinates);
    if (d <= best) {
      best = d;
      closest = z;
    }
  }
  return closest;
}

/** The zone with this id, only if it exists and is active. */
async function findActiveZone(zoneId) {
  if (!zoneId) return null;
  return store.findOne("zones", { id: String(zoneId), isActive: true });
}

module.exports = { detectZone, findActiveZone, cleanCoordinates, toNumber };
