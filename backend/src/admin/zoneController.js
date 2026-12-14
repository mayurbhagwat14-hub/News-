// Admin zone setup: zones are polygons drawn on Google Maps (same as the food app).
const store = require("../shared/store");
const dataService = require("../shared/dataService");
const { cleanCoordinates } = require("../shared/zoneGeo");
const { text } = require("../shared/validate");

/** Zones with how many reporters, users and articles belong to each. */
async function listZones(req, res) {
  const [zones, reporters, users, state] = await Promise.all([
    store.list("zones"),
    store.list("reporters"),
    store.list("users"),
    dataService.getAllState(),
  ]);
  const count = (items, id) => items.filter((i) => i.zoneId === id).length;
  res.json({
    zones: zones.map((z) => ({
      ...z,
      reporterCount: count(reporters, z.id),
      userCount: count(users, z.id),
      articleCount: count(state.articles || [], z.id),
    })),
  });
}

async function getZone(req, res) {
  const zone = await store.findOne("zones", { id: req.params.id });
  if (!zone) return res.status(404).json({ error: "Zone not found" });
  res.json({ zone });
}

/** Validated zone fields from the request: { data } or { status, error }. */
async function readZone(req, currentId) {
  const name = text(req.body?.name, 80);
  const coordinates = cleanCoordinates(req.body?.coordinates);
  if (!name) return { status: 400, error: "Zone name is required" };
  if (!coordinates) return { status: 400, error: "Draw the zone on the map with at least 3 points" };
  const duplicate = (await store.list("zones")).find(
    (z) => z.id !== currentId && z.name.toLowerCase() === name.toLowerCase()
  );
  if (duplicate) return { status: 409, error: `A zone named "${name}" already exists` };

  return { data: {
    name,
    country: text(req.body?.country, 40) || "India",
    serviceLocation: text(req.body?.serviceLocation, 120),
    unit: req.body?.unit === "miles" ? "miles" : "kilometer",
    coordinates,
    isActive: req.body?.isActive !== false,
  } };
}

async function createZone(req, res) {
  const { data, status, error } = await readZone(req);
  if (error) return res.status(status).json({ error });
  res.status(201).json({ zone: await store.insert("zones", data) });
}

async function updateZone(req, res) {
  if (!(await store.findOne("zones", { id: req.params.id }))) {
    return res.status(404).json({ error: "Zone not found" });
  }
  const { data, status, error } = await readZone(req, req.params.id);
  if (error) return res.status(status).json({ error });
  res.json({ zone: await store.update("zones", req.params.id, data) });
}

async function setZoneActive(req, res) {
  const zone = await store.update("zones", req.params.id, { isActive: Boolean(req.body?.isActive) });
  if (!zone) return res.status(404).json({ error: "Zone not found" });
  res.json({ zone });
}

async function deleteZone(req, res) {
  const id = req.params.id;
  const [reporters, users] = await Promise.all([
    store.list("reporters", { zoneId: id }),
    store.list("users", { zoneId: id }),
  ]);
  if (reporters.length || users.length) {
    return res.status(409).json({
      error: `This zone has ${reporters.length} reporter(s) and ${users.length} user(s). Deactivate it instead, or move them first.`,
    });
  }
  if (!(await store.remove("zones", id))) return res.status(404).json({ error: "Zone not found" });
  res.json({ success: true });
}

module.exports = { listZones, getZone, createZone, updateZone, setZoneActive, deleteZone };
