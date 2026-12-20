
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

const resetAdminPassword = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = "admin@borrowbuddy.com";

    const admin = await User.findOne({ email }).select("+password");

    if (!admin) {
      console.log("Admin account not found.");
      return;
    }

    admin.password = "NewAdmin@2026";
    admin.role = "admin";
    admin.isActive = true;

    await admin.save();

    console.log("Admin password updated successfully.");

  } catch (error) {
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
  }
};

resetAdminPassword();
