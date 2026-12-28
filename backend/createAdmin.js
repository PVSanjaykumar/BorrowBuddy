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

    const newPassword = process.env.ADMIN_PASSWORD;

    if (!newPassword || newPassword.length < 8) {
      throw new Error("Set a valid ADMIN_PASSWORD in your environment");
    }

    admin.password = newPassword;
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
