const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  if (!email || !password) {
    console.warn("Admin seed skipped: set ADMIN_EMAIL and ADMIN_PASSWORD in .env.");
    return;
  }
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
    }
    console.log("Admin account is ready.");
    return;
  }
  const hashedPassword = await bcrypt.hash(password, 12);
  await User.create({
    name: process.env.ADMIN_NAME || "CampusConnect Admin",
    rollNumber: "ADMIN",
    email,
    password: hashedPassword,
    role: "admin"
  });
  console.log("Initial admin account created from .env.");
}

module.exports = { seedAdmin };
