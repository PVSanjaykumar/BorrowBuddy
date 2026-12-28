const mongoose = require("mongoose");

const walletTransactionSchema = new mongoose.Schema(
  {
    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wallet",
      required: true,
    },

    type: {
      type: String,
      enum: ["credit", "debit"],
      required: true,
    },

    category: {
      type: String,
      enum: [
        "demo_funding",
        "rental_payment",
        "rental_earning",
        "deposit_hold",
        "deposit_refund",
        "deposit_forfeiture",
      ],
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Transaction amount must be a whole rupee amount",
      },
    },

    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
      max: 10000000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Wallet balance must be a whole rupee amount",
      },
    },

    borrowRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BorrowRequest",
      default: null,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 250,
      required: true,
    },

    idempotencyKey: {
      type: String,
      unique: true,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

walletTransactionSchema.pre("validate", function (next) {
  const expectedTypes = {
    demo_funding: "credit",
    rental_payment: "debit",
    rental_earning: "credit",
    deposit_hold: "debit",
    deposit_refund: "credit",
    deposit_forfeiture: "credit",
  };

  if (
    this.category &&
    this.type &&
    expectedTypes[this.category] !== this.type
  ) {
    this.invalidate("type", "Transaction type does not match its category");
  }

  next();
});

const WalletTransaction = mongoose.model(
  "WalletTransaction",
  walletTransactionSchema,
);

module.exports = WalletTransaction;
