const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  eventTitle: { type: String, required: true },
  eventImage: { type: String, default: "" },
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  rollNumber: { type: String, required: true },
  registeredOn: { type: Date, default: Date.now }
}, { timestamps: true });

registrationSchema.index({ student: 1, event: 1 }, { unique: true });

module.exports = mongoose.model("Registration", registrationSchema);
