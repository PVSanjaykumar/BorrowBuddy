
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");
const Wallet = require("../models/Wallet");

const initializeWallets = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    const users = await User.find({}, "_id");

    let created = 0;
    let existing = 0;

    for (const user of users) {
      const result = await Wallet.updateOne(
        { user: user._id },
        {
          $setOnInsert: {
            user: user._id,
            balance: 5000,
            currency: "INR",
          },
        },
        { upsert: true }
      );

      if (result.upsertedCount === 1) {
        created++;
      } else {
        existing++;
      }
    }

    console.log("Wallet initialization completed");
    console.log("New wallets created:", created);
    console.log("Existing wallets preserved:", existing);
    console.log("Total users:", users.length);

  } catch (error) {
    console.error("Wallet initialization failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

initializeWallets();
