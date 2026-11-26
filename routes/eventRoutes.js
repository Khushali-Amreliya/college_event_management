const express = require("express");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const events = await Event.find().sort({ date: 1, legacyId: 1 });
    res.json({ events: events.map(formatEvent) });
  } catch (error) { next(error); }
});

router.post("/", protect, adminOnly, async (req, res, next) => {
  try {
    const data = validateEvent(req.body);
    const last = await Event.findOne().sort({ legacyId: -1 });
    const event = await Event.create({ ...data, legacyId: (last?.legacyId || 0) + 1 });
    res.status(201).json({ message: "Event created.", event: formatEvent(event) });
  } catch (error) { next(error); }
});

router.put("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const data = validateEvent(req.body);
    const event = await Event.findOneAndUpdate({ _id: req.params.id }, data, { new: true, runValidators: true });
    if (!event) return res.status(404).json({ message: "Event not found." });
    res.json({ message: "Event updated.", event: formatEvent(event) });
  } catch (error) { next(error); }
});

router.delete("/:id", protect, adminOnly, async (req, res, next) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found." });
    await Registration.deleteMany({ event: event._id });
    res.json({ message: "Event and its registrations deleted." });
  } catch (error) { next(error); }
});

function validateEvent(body) {
  const fields = ["title", "category", "date", "time", "venue", "seats", "image", "description"];
  const data = {};
  for (const field of fields) {
    const value = body[field];
    if (value === undefined || String(value).trim() === "") {
      const error = new Error(`${field} is required.`);
      error.status = 400;
      throw error;
    }
    data[field] = String(value).trim();
  }
  return data;
}

function formatEvent(event) {
  return {
    id: event.legacyId,
    _id: event._id,
    title: event.title,
    category: event.category,
    date: event.date,
    time: event.time,
    venue: event.venue,
    seats: event.seats,
    image: event.image,
    description: event.description
  };
}

module.exports = router;
