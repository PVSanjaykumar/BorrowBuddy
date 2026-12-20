require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./models/User");

async function resetPassword() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const user = await User.findOne({
      email: "sanjay.test@example.com"
    }).select("+password");

    if (!user) {
      console.log("Owner account not found.");
      return;
    }

    user.password = "OwnerTest@2026";
    await user.save();

    console.log("Owner password reset successfully.");

  } catch (error) {
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
  }
}

resetPassword();