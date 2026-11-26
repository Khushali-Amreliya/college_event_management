const fs = require("fs");
const path = require("path");
const Event = require("../models/Event");

async function seedEvents() {
  const count = await Event.countDocuments();
  if (count > 0) return;

  const jsonPath = path.join(__dirname, "..", "public", "data", "events.json");
  if (!fs.existsSync(jsonPath)) {
    console.warn("No data/events.json found; events were not seeded.");
    return;
  }
  const items = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const docs = items.map((item) => ({
    legacyId: Number(item.id),
    title: item.title,
    category: item.category,
    date: item.date,
    time: item.time,
    venue: item.venue,
    seats: String(item.seats),
    image: item.image || "images/event.jpg",
    description: item.description
  }));
  await Event.insertMany(docs);
  console.log(`${docs.length} sample events imported into MongoDB.`);
}

module.exports = { seedEvents };
