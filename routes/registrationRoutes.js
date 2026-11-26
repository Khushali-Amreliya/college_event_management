const express = require("express");
const Registration = require("../models/Registration");
const Event = require("../models/Event");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.post("/", protect, async (req, res, next) => {
  try {
    if (req.user.role !== "student") return res.status(403).json({ message: "Only student accounts can register." });
    const event = await Event.findOne({ legacyId: Number(req.body.eventId) });
    if (!event) return res.status(404).json({ message: "Event not found." });

    const existing = await Registration.findOne({ student: req.user._id, event: event._id });
    if (existing) return res.status(409).json({ message: "You are already registered for this event." });

    const registration = await Registration.create({
      student: req.user._id,
      event: event._id,
      eventTitle: event.title,
      eventImage: event.image,
      name: req.user.name,
      email: req.user.email,
      rollNumber: req.user.rollNumber
    });
    res.status(201).json({ message: "Registration successful.", registration: formatRegistration(registration) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "You are already registered for this event." });
    next(error);
  }
});

router.get("/mine", protect, async (req, res, next) => {
  try {
    const items = await Registration.find({ student: req.user._id }).sort({ registeredOn: -1 });
    res.json({ registrations: items.map(formatRegistration) });
  } catch (error) { next(error); }
});

router.get("/", protect, adminOnly, async (req, res, next) => {
  try {
    const items = await Registration.find().sort({ registeredOn: -1 });
    res.json({ registrations: items.map(formatRegistration) });
  } catch (error) { next(error); }
});

router.delete("/:id", protect, async (req, res, next) => {
  try {
    const query = req.user.role === "admin"
      ? { _id: req.params.id }
      : { _id: req.params.id, student: req.user._id };
    const removed = await Registration.findOneAndDelete(query);
    if (!removed) return res.status(404).json({ message: "Registration not found." });
    res.json({ message: "Registration removed." });
  } catch (error) { next(error); }
});

function formatRegistration(item) {
  return {
    registrationId: item._id,
    eventId: item.event,
    eventTitle: item.eventTitle,
    eventImage: item.eventImage,
    name: item.name,
    email: item.email,
    rollNumber: item.rollNumber,
    registeredOn: item.registeredOn
  };
}

module.exports = router;
