// Public zone endpoints used by the user app and reporter signup.
const store = require("../shared/store");
const { detectZone } = require("../shared/zoneGeo");

const publicZone = (z) => z && { id: z.id, name: z.name, serviceLocation: z.serviceLocation || "", coordinates: z.coordinates };

/** GET /api/user/zones: active zones for dropdowns and maps. */
async function listActiveZones(req, res) {
  const zones = await store.list("zones", { isActive: true });
  res.json({ zones: zones.sort((a, b) => a.name.localeCompare(b.name)).map(publicZone) });
}

/** GET /api/user/zones/detect?lat=..&lng=..: which zone a point is in. */
async function detectZoneForPoint(req, res) {
  const zone = await detectZone(req.query.lat, req.query.lng);
  res.json(zone ? { status: "IN_ZONE", zone: publicZone(zone) } : { status: "OUT_OF_ZONE", zone: null });
}

module.exports = { listActiveZones, detectZoneForPoint, publicZone };
