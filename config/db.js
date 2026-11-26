const mongoose = require("mongoose");

async function connectDB() {
  return mongoose.connect(process.env.MONGO_URI);
}

module.exports = connectDB;
