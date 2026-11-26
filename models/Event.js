const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
  legacyId: { type: Number, unique: true, sparse: true },
  title: { type: String, required: true, trim: true },
  category: { type: String, required: true, enum: ["Cultural", "Technical", "Sports", "Workshop"] },
  date: { type: String, required: true },
  time: { type: String, required: true, trim: true },
  venue: { type: String, required: true, trim: true },
  seats: { type: String, required: true, trim: true },
  image: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true }
}, { timestamps: true });

module.exports = mongoose.model("Event", eventSchema);
