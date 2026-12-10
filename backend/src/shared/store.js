// Small collection store: MongoDB when connected, local JSON file otherwise.
const crypto = require("crypto");
const { isMongoReady } = require("../config/database");
const { readDb, writeDb } = require("./db");
const models = require("../models/Portal");

const matches = (doc, query) => Object.entries(query).every(([k, v]) => doc[k] === v);
const newestFirst = (a, b) => String(b.createdAt).localeCompare(String(a.createdAt));

async function list(name, query = {}) {
  const docs = isMongoReady()
    ? await models[name].find(query).select("-_id").lean()
    : (readDb()[name] || []).filter((d) => matches(d, query));
  return docs.sort(newestFirst);
}

async function findOne(name, query) {
  return (await list(name, query))[0] || null;
}

async function insert(name, data) {
  const doc = {
    id: data.id || `${name.slice(0, 3)}-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
    ...data,
  };
  if (isMongoReady()) {
    await models[name].create(doc);
    return doc;
  }
  const db = readDb();
  db[name] = [...(db[name] || []), doc];
  writeDb(db);
  return doc;
}

async function update(name, id, patch) {
  if (isMongoReady()) {
    return models[name]
      .findOneAndUpdate({ id }, { $set: patch }, { returnDocument: "after" })
      .select("-_id")
      .lean();
  }
  const db = readDb();
  const doc = (db[name] || []).find((d) => d.id === id);
  if (!doc) return null;
  Object.assign(doc, patch);
  writeDb(db);
  return doc;
}

async function remove(name, id) {
  if (isMongoReady()) {
    return (await models[name].deleteOne({ id })).deletedCount > 0;
  }
  const db = readDb();
  const before = (db[name] || []).length;
  db[name] = (db[name] || []).filter((d) => d.id !== id);
  writeDb(db);
  return db[name].length < before;
}

module.exports = { list, findOne, insert, update, remove };
