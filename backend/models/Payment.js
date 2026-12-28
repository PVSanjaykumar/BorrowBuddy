const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    borrowRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BorrowRequest",
      required: true,
      unique: true,
    },

    borrower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    rentalAmount: {
      type: Number,
      required: true,
      min: 0,
      max: 10000000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Rental amount must be a whole rupee amount",
      },
    },

    refundableDeposit: {
      type: Number,
      required: true,
      min: 0,
      max: 500000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Refundable deposit must be a whole rupee amount",
      },
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 1,
      max: 10500000,
      validate: {
        validator: Number.isSafeInteger,
        message: "Total amount must be a whole rupee amount",
      },
    },

    status: {
      type: String,
      enum: ["paid", "refunded", "disputed", "completed"],
      default: "paid",
    },

    paidAt: {
      type: Date,
      default: Date.now,
    },

    depositRefundedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

paymentSchema.pre("validate", function (next) {
  if (
    this.borrower &&
    this.owner &&
    this.borrower.toString() === this.owner.toString()
  ) {
    this.invalidate("owner", "Borrower and owner cannot be the same user");
  }

  if (
    Number.isSafeInteger(this.rentalAmount) &&
    Number.isSafeInteger(this.refundableDeposit) &&
    Number.isSafeInteger(this.totalAmount) &&
    this.totalAmount !== this.rentalAmount + this.refundableDeposit
  ) {
    this.invalidate(
      "totalAmount",
      "Total amount must equal rental amount plus refundable deposit",
    );
  }

  next();
});

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;
