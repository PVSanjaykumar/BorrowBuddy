const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    balance: {
      type: Number,
      required: true,
      default: 5000,
      min: 0,
      max: 10000000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Wallet balance must be a whole rupee amount",
      },
    },

    currency: {
      type: String,
      default: "INR",
      enum: ["INR"],
    },
  },
  {
    timestamps: true,
  },
);

const Wallet = mongoose.model("Wallet", walletSchema);

module.exports = Wallet;
