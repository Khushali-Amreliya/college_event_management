const express = require("express");
const User = require("../models/User");
const Registration = require("../models/Registration");
const Event = require("../models/Event");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.get("/stats", protect, adminOnly, async (req, res, next) => {
  try {
    const [totalEvents, totalRegistrations, totalStudents, recentRegistrations] = await Promise.all([
      Event.countDocuments(),
      Registration.countDocuments(),
      User.countDocuments({ role: "student" }),
      Registration.find().sort({ registeredOn: -1 }).limit(5).lean()
    ]);
    res.json({ totalEvents, totalRegistrations, totalStudents, recentRegistrations });
  } catch (error) { next(error); }
});

router.get("/students", protect, adminOnly, async (req, res, next) => {
  try {
    const students = await User.find({ role: "student" }).select("name email rollNumber createdAt").sort({ createdAt: -1 }).lean();
    const counts = await Registration.aggregate([
      { $group: { _id: "$student", count: { $sum: 1 } } }
    ]);
    const countMap = new Map(counts.map((item) => [String(item._id), item.count]));
    res.json({ students: students.map((user) => ({ ...user, registrationCount: countMap.get(String(user._id)) || 0 })) });
  } catch (error) { next(error); }
});

module.exports = router;
